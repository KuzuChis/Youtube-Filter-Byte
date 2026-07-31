import os
import streamlit as st
from dotenv import load_dotenv, find_dotenv
from auth import Authentication
from model_handler import ModelHandler
from pages import LoginPage, RegisterPage, AdminPage, UserPage

# -----------------------------------------------------------------
# 1. PENGATURAN AWAL APLIKASI
# -----------------------------------------------------------------
st.set_page_config(page_title="Simulasi Filter Komentar", layout="wide")

load_dotenv(find_dotenv())
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# -----------------------------------------------------------------
# 2. INISIALISASI OBJEK UTAMA
# -----------------------------------------------------------------

@st.cache_resource
def get_auth_service():
    """Membuat satu instance layanan otentikasi."""
    return Authentication(SUPABASE_URL, SUPABASE_KEY)

@st.cache_resource
def get_model_handler(_auth: Authentication):
    """Membuat satu instance layanan model AI, tergantung pada auth."""
    return ModelHandler(auth_service=_auth)

@st.cache_resource
def get_page_definitions(_auth, _model_handler):
    """Membuat objek-objek halaman."""
    return {
        'login': LoginPage(_auth),
        'register': RegisterPage(_auth),
        # PERUBAHAN: AdminPage sekarang menerima _model_handler
        'admin': AdminPage(_auth, _model_handler),
        'user': UserPage(_auth, _model_handler)
    }

# -----------------------------------------------------------------
# 3. LOGIKA ROUTING HALAMAN
# -----------------------------------------------------------------

def main():
    """Fungsi utama untuk menjalankan aplikasi."""
    
    if 'page' not in st.session_state:
        st.session_state['page'] = 'login'
    if 'logged_in' not in st.session_state:
        st.session_state['logged_in'] = False
    
    # 1. Buat auth service
    auth_service = get_auth_service()
    
    # 2. Buat model handler
    model_handler = get_model_handler(auth_service)
    
    # 3. Buat definisi halaman
    pages = get_page_definitions(auth_service, model_handler)

    current_page_key = st.session_state['page']
    
    if not st.session_state['logged_in']:
        if current_page_key not in ['login', 'register']:
            st.session_state['page'] = 'login'
            current_page_key = 'login'

    elif st.session_state['logged_in']:
         if current_page_key in ['login', 'register']:
             st.session_state['page'] = 'admin' if st.session_state['role'] == 1 else 'user'
             current_page_key = st.session_state['page']

    if current_page_key in pages:
        pages[current_page_key].render()
    else:
        st.error("Halaman tidak ditemukan.")
        st.session_state['page'] = 'login'
        st.rerun()

if __name__ == "__main__":
    main()