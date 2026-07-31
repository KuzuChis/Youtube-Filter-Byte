import streamlit as st
import base64
import os
import pandas as pd
from auth import Authentication
from model_handler import ModelHandler
import io 

def load_css(file_name):
    """Membaca file CSS lokal."""
    try:
        with open(file_name) as f:
            st.markdown(f'<style>{f.read()}</style>', unsafe_allow_html=True)
    except FileNotFoundError:
        st.error(f"File CSS '{file_name}' tidak ditemukan.")

class BasePage:
    """Class dasar untuk semua halaman."""
    def __init__(self, auth: Authentication):
        self.auth = auth

    def logout(self):
        """Membersihkan session state dan kembali ke login."""
        keys_to_keep = []
        for key in list(st.session_state.keys()):
            if key not in keys_to_keep:
                del st.session_state[key]
        st.session_state['page'] = 'login'
        st.session_state['logged_in'] = False
        st.rerun()

    def validate_input(self, text):
        """Memvalidasi input teks sesuai ToS."""
        try:
            encoded_text = text.encode('utf-8')
            byte_len = len(encoded_text)
            if byte_len > 512:
                return False, f"Teks terlalu panjang ({byte_len} bytes). Maksimal 512 bytes sesuai ToS."
        except Exception as e:
             return False, f"Gagal memproses panjang byte: {e}"

        try:
            text.encode('utf-8').decode('utf-8')
        except UnicodeError as e:
            invalid_chars = []
            for i, char in enumerate(text):
                try:
                    char.encode('utf-8')
                except UnicodeError:
                    invalid_chars.append(f"'{char}' di posisi {i}")
            if invalid_chars:
                return False, f"Terdapat karakter yang tidak didukung UTF-8: {', '.join(invalid_chars)}. Mohon hapus karakter tersebut."
            return False, "Teks mengandung karakter encoding yang tidak valid."

        return True, ""

# --- Halaman Login---
class LoginPage(BasePage):
    def render(self):
        load_css("src/style.css")
        st.markdown("""
            <style>
                div[data-testid="stHorizontalBlock"] { align-items: center; }
                div[data-testid="column"]:nth-of-type(1) { display: flex; justify-content: flex-end !important; padding-right: 5px !important; }
                div[data-testid="column"]:nth-of-type(1) p { margin: 0 !important; text-align: right; color: #AAA; font-size: 0.9rem; }
                div[data-testid="column"]:nth-of-type(2) { display: flex; justify-content: flex-start !important; padding-left: 0px !important; }
                div[data-testid="column"]:nth-of-type(2) button { margin: 0 !important; padding: 0 !important; border: none !important; background: transparent !important; color: #3EA6FF !important; font-weight: bold !important; line-height: 1.2 !important; }
                div[data-testid="column"]:nth-of-type(2) button:hover { color: #65B8FF !important; text-decoration: underline; }
            </style>
        """, unsafe_allow_html=True)

        st.markdown('<div class="form-container">', unsafe_allow_html=True)
        st.markdown("<h1>Login Form</h1>", unsafe_allow_html=True)
        
        username = st.text_input("Username", placeholder="Enter Your Username")
        password = st.text_input("Password", placeholder="Enter Your Password", type="password")
        
        if st.button("Login", use_container_width=True, type="primary"):
            success, message, status = self.auth.login_user(username, password)
            if success:
                st.session_state['logged_in'] = True
                st.session_state['username'] = username
                st.session_state['role'] = status
                st.session_state['page'] = 'admin' if status == 1 else 'user'
                st.rerun()
            else:
                st.warning(message)
        
        st.markdown("<br>", unsafe_allow_html=True)
        
        col1, col2 = st.columns([1, 1]) 
        with col1: st.markdown("Dont have account?")
        with col2:
            if st.button("Sign up Here", type="secondary", key="login_to_reg"):
                st.session_state['page'] = 'register'
                st.rerun()
        st.markdown('</div>', unsafe_allow_html=True)

# --- Halaman Register---
class RegisterPage(BasePage):
    def render(self):
        load_css("src/style.css")
        st.markdown("""
            <style>
                div[data-testid="stHorizontalBlock"] { align-items: center; }
                div[data-testid="column"]:nth-of-type(1) { display: flex; justify-content: flex-end !important; padding-right: 5px !important; }
                div[data-testid="column"]:nth-of-type(1) p { margin: 0 !important; text-align: right; color: #AAA; font-size: 0.9rem; }
                div[data-testid="column"]:nth-of-type(2) { display: flex; justify-content: flex-start !important; padding-left: 0px !important; }
                div[data-testid="column"]:nth-of-type(2) button { margin: 0 !important; padding: 0 !important; border: none !important; background: transparent !important; color: #3EA6FF !important; font-weight: bold !important; line-height: 1.2 !important; }
                div[data-testid="column"]:nth-of-type(2) button:hover { color: #65B8FF !important; text-decoration: underline; }
            </style>
        """, unsafe_allow_html=True)

        st.markdown('<div class="form-container">', unsafe_allow_html=True)
        st.markdown("<h1>SignUp Form</h1>", unsafe_allow_html=True)
        
        username = st.text_input("Username", placeholder="Enter Your Username")
        password = st.text_input("Password", placeholder="Enter Your Password", type="password")
        confirm_password = st.text_input("Confirm Password", placeholder="Enter Your Password", type="password")
        
        if st.button("Sign Up", use_container_width=True, type="primary"):
            success, message = self.auth.register_user(username, password, confirm_password)
            if success:
                st.success(message)
                st.session_state['page'] = 'login'
                st.rerun()
            else:
                st.warning(message)
        
        st.markdown("<br>", unsafe_allow_html=True)
        
        col1, col2 = st.columns([1, 1])
        with col1: st.markdown("Already have an account?")
        with col2:
            if st.button("Sign in Here", type="secondary", key="reg_to_login"):
                st.session_state['page'] = 'login'
                st.rerun()
        st.markdown('</div>', unsafe_allow_html=True)

# --- Halaman Admin---
class AdminPage(BasePage):
    def __init__(self, auth: Authentication, model_handler: ModelHandler):
        super().__init__(auth)
        self.model_handler = model_handler
        self.model, self.tokenizer = self.model_handler.load_model()

    def render(self):
        if 'admin_page' not in st.session_state:
            st.session_state['admin_page'] = 'View Model Evaluation'

        st.sidebar.title("Admin Panel")
        
        page_options = ["View Model Evaluation", "Manage User", "Check Text"]
        try:
            current_page_index = page_options.index(st.session_state.admin_page)
        except ValueError:
            current_page_index = 0 
            st.session_state.admin_page = page_options[0]

        page_choice = st.sidebar.radio(
            "Navigation",
            page_options,
            index=current_page_index
        )
        
        if page_choice != st.session_state.admin_page:
            st.session_state.admin_page = page_choice
            if 'inspect_user' in st.session_state:
                del st.session_state['inspect_user']
            st.rerun()

        st.sidebar.divider()
        if st.sidebar.button("Log Out"):
            self.logout()

        if st.session_state.admin_page == "View Model Evaluation":
            self.render_model_evaluation()
        elif st.session_state.admin_page == "Manage User":
            self.render_user_management()
        elif st.session_state.admin_page == "Check Text":
            self.render_check_text()

    def render_model_evaluation(self):
        st.title("View Model Evaluation")
        models = self.auth.get_all_models()
        if not models: st.warning("Tidak ada model yang ditemukan di database."); return
        model_options = [f"{m['id']} ({'Aktif' if m['Status'] else 'Non-Aktif'})" for m in models]
        selected_option = st.selectbox("Pilih Versi Model:", model_options)
        if not selected_option: st.stop()
        selected_model_id = selected_option.split(" ")[0]
        details = self.auth.get_model_details(selected_model_id)
        if not details: st.error("Gagal mengambil detail model."); return

        st.subheader(f"Evaluation Metrics for: `{selected_model_id}`")
        data = {
            'precision': [details.get('Precision_label_0', 0), details.get('Precision_label_1', 0)],
            'recall': [details.get('Recall_label_0', 0), details.get('Recall_label_1', 0)],
            'f1-score': [details.get('F1Score_label_0', 0), details.get('F1Score_label_1', 0)],
        }
        st.dataframe(pd.DataFrame(data, index=['Bukan Judi (0)', 'Judi (1)']).style.format("{:.5f}"))

        st.subheader("Summary")
        col1, col2, col3, col4 = st.columns(4)
        col1.metric("Accuracy", f"{details.get('Accuracy', 0):.5f}")
        col2.metric("Weighted AVG Precision", f"{details.get('Precision_AVG', 0):.5f}")
        col3.metric("Weighted AVG Recall", f"{details.get('Recall_AVG', 0):.5f}") 
        col4.metric("Weighted AVG F1-Score", f"{details.get('F1Score_AVG', 0):.5f}")
        
        st.subheader("Confusion Matrix")
        image_path = f"model_visuals/{selected_model_id}_confusion_matrix.png"
        if os.path.isfile(image_path): st.image(image_path)
        else: st.warning(f"Gambar confusion matrix tidak ditemukan di `{image_path}`")

    def render_user_management(self):
        st.title("Manage User Risk Analysis")
        
        # --- LOGIKA TAMPILAN DETAIL USER ---
        if 'inspect_user' in st.session_state:
            self.render_user_detail_view(st.session_state['inspect_user'])
            return
        # -----------------------------------

        st.info("Menampilkan analisis risiko user berdasarkan riwayat komentar mereka.")
        users = self.auth.get_all_users()
        if not users: st.info("Tidak ada user (non-admin) terdaftar."); return

        for user in users:
            username = user['Username']
            stats = self.auth.get_user_risk_stats(username)
            risk = stats['risk_percent']
            total_comments = stats['total']
            
            if risk > 50:
                status_color = "#FF4B4B" # Merah
                status_text = "DANGEROUS"
            elif risk > 0:
                status_color = "#FFA500" # Orange
                status_text = "WARNING"
            else:
                status_color = "#4CAF50" # Hijau
                status_text = "SAFE"

            with st.container(border=True):
                c1, c2, c3 = st.columns([0.35, 0.35, 0.3])
                with c1:
                    st.subheader(username)
                    st.caption(f"Total Komentar: {total_comments}")
                
                with c2:
                    st.markdown(f"**Risk Level:**")
                    st.markdown(f"<h3 style='color: {status_color}; margin:0;'>{status_text} ({risk:.1f}%)</h3>", unsafe_allow_html=True)

                with c3:
                    st.write("")
                    if st.button("📄 Lihat Detail", key=f"view_detail_{username}", use_container_width=True):
                        st.session_state['inspect_user'] = username
                        st.rerun()
                    
                    confirm_key = f"confirm_del_user_{username}"
                    if st.session_state.get(confirm_key, False):
                        st.warning("Hapus User?")
                        col_y, col_n = st.columns(2)
                        if col_y.button("Ya", key=f"yes_{username}"):
                            self.auth.delete_user(username); st.session_state[confirm_key] = False; st.rerun()
                        if col_n.button("Batal", key=f"no_{username}"):
                            st.session_state[confirm_key] = False; st.rerun()
                    else:
                        if st.button("🗑️ Hapus User", key=f"del_{username}", use_container_width=True):
                            st.session_state[confirm_key] = True; st.rerun()

    def render_user_detail_view(self, username):
        """Menampilkan daftar komentar spesifik untuk satu user (READ ONLY)."""
        st.markdown(f"### Riwayat Komentar: `{username}`")
        if st.button("← Kembali ke Daftar User"):
            del st.session_state['inspect_user']
            st.rerun()
        
        st.divider()
        
        comments = self.auth.get_comments(filter_status="All", username=username)
        
        if not comments:
            st.info("User ini belum memiliki riwayat komentar.")
            return

        st.markdown("""
            <style>
                .comment-card-safe { background-color: #1e3a23; border: 1px solid #4CAF50; border-radius: 8px; padding: 10px; margin-bottom: 10px; }
                .comment-card-judi { background-color: #3a1e1e; border: 1px solid #F44336; border-radius: 8px; padding: 10px; margin-bottom: 10px; }
                .status-label-safe { color: #4CAF50; font-weight: bold; }
                .status-label-judi { color: #F44336; font-weight: bold; }
                .meta-text { font-size: 0.8em; color: #aaa; }
            </style>
        """, unsafe_allow_html=True)

        for comment in comments:
            is_safe = comment['Status']
            card_class = "comment-card-safe" if is_safe else "comment-card-judi"
            status_html = '<span class="status-label-safe">AMAN</span>' if is_safe else '<span class="status-label-judi">JUDI ONLINE</span>'
            
            # Tampilkan kartu komentar tanpa tombol hapus
            st.markdown(f"""
                <div class="{card_class}">
                    <div>{status_html} | <span class="meta-text">Model: {comment['Model_id']}</span></div>
                    <div style="margin-top: 5px; font-size: 1.1em;">"{comment['Komentar']}"</div>
                </div>
            """, unsafe_allow_html=True)

    def render_check_text(self):
        st.title("Check Text Spams (Admin Tools)")
        st.write("Masukkan teks di bawah ini untuk memeriksa apakah mengandung unsur promosi judi online.")
        
        st.markdown("""
            <style>
                .result-card-safe { background-color: #1e3a23; border: 2px solid #4CAF50; border-radius: 10px; padding: 20px; text-align: center; color: #fff; margin-top: 20px; }
                .result-card-judi { background-color: #3a1e1e; border: 2px solid #F44336; border-radius: 10px; padding: 20px; text-align: center; color: #fff; margin-top: 20px; }
                .result-title { font-size: 24px; font-weight: bold; margin-bottom: 10px; display: block; }
                .result-icon { font-size: 40px; display: block; margin-bottom: 10px; }
                .result-confidence { font-size: 16px; color: #ddd; margin-top: 10px; display: block; font-style: italic; }
            </style>
        """, unsafe_allow_html=True)

        text_input = st.text_area("Input Text", height=150, placeholder="Ketik teks di sini...")
        
        if st.button("Check Text", use_container_width=True, type="primary"):
            if not text_input:
                st.warning("Mohon masukkan teks terlebih dahulu.")
            else:
                is_valid, error_msg = self.validate_input(text_input)
                if not is_valid:
                    st.error(f"Input Ditolak: {error_msg}")
                else:
                    prediction_result, confidence = self.model_handler.predict_new_text(text_input, self.model, self.tokenizer)
                    if prediction_result:
                        clean_prediction = prediction_result.strip().lower()
                        is_judi = (clean_prediction == "judi")
                        confidence_percent = confidence * 100
                        
                        if is_judi:
                            st.markdown(f"""
                                <div class="result-card-judi">
                                    <span class="result-icon">🚨</span>
                                    <span class="result-title">Terdeteksi Promosi Judi Online</span>
                                    <span class="result-confidence">Tingkat Keyakinan: {confidence_percent:.2f}%</span>
                                </div>
                            """, unsafe_allow_html=True)
                        else:
                            st.markdown(f"""
                                <div class="result-card-safe">
                                    <span class="result-icon">✅</span>
                                    <span class="result-title">Teks Aman</span>
                                    <span class="result-confidence">Tingkat Keyakinan: {confidence_percent:.2f}%</span>
                                </div>
                            """, unsafe_allow_html=True)
                    else:
                        st.error("Gagal melakukan prediksi.")


# --- Halaman User (User Page) ---
class UserPage(BasePage):
    def __init__(self, auth: Authentication, model_handler: ModelHandler):
        super().__init__(auth)
        self.model_handler = model_handler
        self.ICON_PATH = "src/assets/userIcon.jpg"
        self.model, self.tokenizer = self.model_handler.load_model()
        self.active_model_id = self.model_handler.active_model_id
        self.icon_base64 = self.get_image_base64(self.ICON_PATH)

    def apply_custom_css(self):
        st.markdown("""
            <style>
                .css-18e3th9 { padding-top: 1rem; }
                div[data-testid="stHorizontalBlock"] .stButton button { background-color: #FF4B4B; color: white; border-radius: 18px; font-weight: bold; }
                body { background-color: #0F0F0F; color: #F1F1F1; }
                .stApp { background-color: #0F0F0F; }
                .stTextInput > div > div > input { background-color: transparent; color: #F1F1F1; border: none; border-bottom: 1px solid #717171; border-radius: 0; padding-left: 0; }
                .stTextInput > div > div > input:focus { border-bottom: 2px solid #F1F1F1; box-shadow: none; }
                .stButton[data-testid="stFormSubmitButton"] > button { background-color: #3EA6FF; color: #0F0F0F; border: none; border-radius: 18px; padding: 0.5rem 1rem; font-weight: bold; }
                
                /* Layout Youtube */
                .comment-container { display: flex; align-items: flex-start; gap: 1rem; margin-top: 1.5rem; }
                .comment-icon img { border-radius: 50%; width: 40px; height: 40px; object-fit: cover; }
                .comment-body { display: flex; flex-direction: column; }
                .comment-username { font-weight: bold; font-size: 0.9rem; margin-bottom: 2px; }
                .comment-text { font-size: 1rem; word-wrap: break-word; }
                .comment-meta { font-size: 0.75rem; color: #AAA; margin-top: 4px; }
                .stDivider { border-color: #3F3F3F; }
            </style>
            """, unsafe_allow_html=True)

    @st.cache_data
    def get_image_base64(_self, path):
        if not os.path.isfile(path): return None 
        try:
            with open(path, "rb") as img_file: return base64.b64encode(img_file.read()).decode()
        except Exception: return None

    def draw_comment(self, username, comment_text):
        icon_html = f'<img src="data:image/jpeg;base64,{self.icon_base64}" alt="user icon">' if self.icon_base64 else '<div style="width:40px; height:40px; background-color: #555; border-radius: 50%;"></div>'
        # Tambahkan Video ID Statis
        st.markdown(f"""
            <div class="comment-container">
                <div class="comment-icon"> {icon_html} </div>
                <div class="comment-body">
                    <span class="comment-username">@{username}</span>
                    <span class="comment-text">{comment_text}</span>
                    <span class="comment-meta">Video ID: 356MRZ6P5h0</span>
                </div>
            </div>
        """, unsafe_allow_html=True)

    def render(self):
        """Render utama User Page."""
        self.apply_custom_css()

        if self.model is None or self.tokenizer is None:
            st.warning("Model AI gagal dimuat.", icon="🚫"); st.stop()

        st.sidebar.title("User Panel")
        st.sidebar.info("Simulasi Youtube Player")
        st.sidebar.divider()
        if st.sidebar.button("Log Out"):
            self.logout()

        self.render_youtube_simulation()

    def render_youtube_simulation(self):
        """Halaman Asli Simulasi Youtube dengan Player."""
        
        # 1. VIDEO PLAYER AREA (Layout Youtube)
        st.video("https://www.youtube.com/watch?v=ew1mimPIIhE")

        st.markdown("### Simulasi Video Judul: 'Cara Menang Mudah (Contoh)'")
        st.write("1.2M views")
        
        st.divider()

        # 2. COMMENT SECTION
        st.markdown("<h4>Komentar</h4>", unsafe_allow_html=True)
        
        st.markdown('<div class="comment-input-area">', unsafe_allow_html=True)
        col_i1, col_i2 = st.columns([0.07, 0.93])
        with col_i1:
            icon_html = f'<img src="data:image/jpeg;base64,{self.icon_base64}" alt="user icon">' if self.icon_base64 else ''
            st.markdown(f'<div class="comment-icon" style="margin-top: 5px;">{icon_html}</div>', unsafe_allow_html=True)
        with col_i2:
            with st.form(key="comment_form", clear_on_submit=True):
                user_input = st.text_input("Tambahkan komentar...", placeholder="Tambahkan komentar...", label_visibility="collapsed")
                submit_comment = st.form_submit_button(label="Komentar")

        if submit_comment:
            if not user_input:
                st.toast("Komentar tidak boleh kosong.", icon="⚠️")
            else:
                is_valid, error_msg = self.validate_input(user_input)
                if not is_valid:
                    st.error(f"Input Ditolak: {error_msg}")
                else:
                    prediction_result, confidence = self.model_handler.predict_new_text(user_input, self.model, self.tokenizer)
                    if prediction_result is not None:
                        clean_prediction = prediction_result.strip().lower()
                        is_judi = (clean_prediction == "judi")
                        status_bool = not is_judi
                        
                        if not self.active_model_id:
                            st.error("GAGAL MENYIMPAN: ID model aktif tidak ditemukan."); return
                        
                        self.auth.save_comment(
                            comment_text=user_input, status=status_bool, 
                            username=st.session_state['username'], model_id=self.active_model_id 
                        )
                        
                        if is_judi: 
                            st.toast(f"Komentar terdeteksi: '{clean_prediction}'", icon="🚨")
                        st.rerun()
                    else: st.toast("Error: Gagal memproses komentar.", icon="❌")

        comments_to_show = self.auth.get_comments(filter_status="Aman")

        if not comments_to_show:
            st.caption("Belum ada komentar (yang aman) untuk ditampilkan.")
        else:
            for comment in comments_to_show:
                self.draw_comment(username=comment["Username"], comment_text=comment["Komentar"])