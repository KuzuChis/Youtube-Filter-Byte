import streamlit as st
from supabase import create_client, Client

class Authentication:
    def __init__(self, url: str, key: str):
        """Inisialisasi koneksi ke Supabase."""
        try:
            self.client: Client = create_client(url, key)
        except Exception as e:
            st.error(f"Gagal terhubung ke Supabase. Cek URL/Key. Error: {e}")
            st.stop()

    def check_user_exists(self, username: str) -> bool:
        """Mengecek apakah username sudah ada di database."""
        try:
            data = self.client.table("User").select("Username").eq("Username", username).execute()
            return len(data.data) > 0
        except Exception as e:
            st.error(f"Error saat mengecek user: {e}")
            return False

    def register_user(self, username: str, password: str, confirm_password: str) -> (bool, str):
        """Mendaftarkan user baru."""
        if not username or not password or not confirm_password:
            return False, "Semua field harus diisi."
        
        if password != confirm_password:
            return False, "Password dan Konfirmasi Password tidak sama."
        
        if self.check_user_exists(username):
            return False, f"Username '{username}' sudah terdaftar. Silakan gunakan username lain."

        try:
            self.client.table("User").insert({
                "Username": username,
                "Password": password,
                "Status": False
            }).execute()
            return True, "Registrasi berhasil! Silakan login."
        except Exception as e:
            return False, f"Error saat registrasi: {e}"

    def login_user(self, username: str, password: str) -> (bool, str, int):
        """Mencoba login user."""
        if not username or not password:
            return False, "Username dan Password harus diisi.", -1
            
        try:
            data = self.client.table("User").select("*").eq("Username", username).execute()
            
            if not data.data:
                return False, "Username tidak ditemukan.", -1
            
            user = data.data[0]
            
            if user["Password"] != password:
                return False, "Password salah.", -1
            
            user_status = 1 if user["Status"] else 0
            return True, "Login berhasil!", user_status
            
        except Exception as e:
            return False, f"Error saat login: {e}", -1

    def save_comment(self, comment_text: str, status: bool, username: str, model_id: str):
        """Menyimpan komentar ke database."""
        try:
            self.client.table("Komentar_Video").insert({
                "Komentar": comment_text,
                "Status": status, # True jika aman (Label 0), False jika terdeteksi (Label 1)
                "Username": username,
                "Model_id": model_id
            }).execute()
            print(f"Komentar dari {username} berhasil disimpan.")
        except Exception as e:
            st.error(f"Gagal menyimpan komentar ke DB: {e}")

    def get_active_model_id(self) -> str | None:
        """Mengambil ID model yang statusnya True (aktif)."""
        try:
            data = self.client.table("Model").select("id").eq("Status", True).limit(1).execute()
            
            if data.data:
                model_id = data.data[0]['id']
                return model_id
            else:
                st.error("Tidak ada model yang ditandai 'Aktif' (Status=True) di database Supabase.")
                return None
        except Exception as e:
            st.error(f"Gagal mengambil model aktif dari Supabase: {e}")
            return None

    # --- FUNGSI ADMIN ---

    def get_all_models(self) -> list:
        """Mengambil SEMUA model dari database untuk dropdown admin."""
        try:
            data = self.client.table("Model").select("id, Status").order("id", desc=False).execute()
            return data.data
        except Exception as e:
            st.error(f"Gagal mengambil daftar model: {e}")
            return []

    def get_model_details(self, model_id: str) -> dict | None:
        try:
            select_columns = (
                'id, Status, Accuracy, F1Score_AVG, Precision_AVG, Recall_AVG, '
                'F1Score_label_1, F1Score_label_0, Precision_label_1, Precision_label_0, '
                'Recall_label_1, Recall_label_0'
            )
            data = self.client.table("Model").select(select_columns).eq("id", model_id).limit(1).execute()
            if data.data:
                return data.data[0]
            else:
                return None
        except Exception as e:
            st.error(f"Gagal mengambil detail model: {e}")
            return None

    def get_comments(self, filter_status: str = "All", username: str = None) -> list:
        """Mengambil komentar dengan filter."""
        try:
            # Ambil Status, Username, Komentar, dan Model_id
            query = self.client.table("Komentar_Video").select("Komentar_Video_Id, Komentar, Status, Username, Model_id")
            
            if filter_status == "Aman":
                query = query.eq("Status", True)
            elif filter_status == "Judi":
                query = query.eq("Status", False)
            
            if username:
                query = query.eq("Username", username)
                
            data = query.order("Komentar_Video_Id", desc=True).limit(100).execute()
            return data.data
        except Exception as e:
            st.error(f"Error mengambil komentar: {e}")
            return []

    def delete_comment(self, comment_id: int) -> bool:
        """Menghapus komentar berdasarkan ID-nya."""
        try:
            self.client.table("Komentar_Video").delete().eq("Komentar_Video_Id", comment_id).execute()
            return True
        except Exception as e:
            st.error(f"Gagal menghapus komentar: {e}")
            return False

    def get_all_users(self) -> list:
        """Mengambil HANYA user biasa (Status=False)."""
        try:
            data = self.client.table("User").select("Username, Status").eq("Status", False).order("Username", desc=False).execute()
            return data.data
        except Exception as e:
            st.error(f"Gagal mengambil daftar user: {e}")
            return []
            
    # --- BARU: FUNGSI HITUNG RISIKO USER ---
    def get_user_risk_stats(self, username: str) -> dict:
        """
        Menghitung seberapa berbahaya user berdasarkan histori komentar.
        Mengembalikan: {total: int, judi: int, risk_percent: float}
        """
        try:
            # Ambil semua komentar user ini
            data = self.client.table("Komentar_Video").select("Status").eq("Username", username).execute()
            comments = data.data
            
            total = len(comments)
            if total == 0:
                return {"total": 0, "judi": 0, "risk_percent": 0.0}
            
            # Status False = Judi (berdasarkan logika save_comment: False jika terdeteksi)
            # Hitung jumlah komentar dengan Status=False
            judi_count = sum(1 for c in comments if c['Status'] is False)
            
            risk_percent = (judi_count / total) * 100
            return {"total": total, "judi": judi_count, "risk_percent": risk_percent}
            
        except Exception as e:
            print(f"Error calculating stats for {username}: {e}")
            return {"total": 0, "judi": 0, "risk_percent": 0.0}

    def delete_user(self, username: str) -> bool:
        """Menghapus user berdasarkan username."""
        try:
            self.client.table("User").delete().eq("Username", username).execute()
            st.toast(f"User {username} berhasil dihapus.")
            return True
        except Exception as e:
            st.error(f"Gagal menghapus user: {e}")
            return False