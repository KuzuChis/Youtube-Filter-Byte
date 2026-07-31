import streamlit as st
import torch
import torch.nn.functional as F
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import os
import importlib
from auth import Authentication # <-- 1. Impor class Authentication

class ModelHandler:
    
    # 2. Ubah __init__
    def __init__(self, auth_service: Authentication):
        """
        Inisialisasi model handler dengan mengambil model aktif
        dari database via auth_service.
        """
        print("ModelHandler: Menginisialisasi...")
        self.auth_service = auth_service
        
        # 3. Dapatkan ID model aktif dari Supabase
        self.active_model_id = self.auth_service.get_active_model_id()
        
        if self.active_model_id:
            # 4. Tentukan path model secara dinamis
            # Asumsi: ID di DB (misal: "bert-v1") = nama folder di "model/"
            self.MODEL_PATH = os.path.join("model", self.active_model_id)
            print(f"ModelHandler: Path model diatur ke: {self.MODEL_PATH}")
        else:
            self.MODEL_PATH = None
            print("ModelHandler: TIDAK ADA MODEL AKTIF. Path tidak diatur.")
        
        self.device = None

    @st.cache_resource
    def load_model(_self): # Tetap gunakan _self untuk caching
        """
        Memuat model dan tokenizer dari path dinamis (_self.MODEL_PATH).
        """
        print("Memuat model...")

        # 5. Tambahkan cek keamanan jika tidak ada model aktif
        if not _self.MODEL_PATH:
            st.error("Gagal memuat model: Tidak ada model aktif yang terkonfigurasi di database.")
            return None, None

        accelerate_installed = importlib.util.find_spec("accelerate")
        if accelerate_installed is None:
            st.error("FATAL: Library 'accelerate' tidak ditemukan.")
            return None, None
        else:
            print("Library 'accelerate' ditemukan. Melanjutkan pemuatan...")

        # 6. Cek direktori berdasarkan path dinamis
        if not os.path.isdir(_self.MODEL_PATH):
            st.error(f"Direktori model tidak ditemukan di path: '{_self.MODEL_PATH}'.")
            st.error(f"Pastikan ID model di database ('{_self.active_model_id}') SAMA PERSIS dengan nama folder di dalam direktori 'model/'.")
            return None, None

        try:
            # 7. Muat model dari path dinamis
            tokenizer = AutoTokenizer.from_pretrained(_self.MODEL_PATH, local_files_only=True)
            
            model = AutoModelForSeq2SeqLM.from_pretrained(
                _self.MODEL_PATH, 
                local_files_only=True,
                device_map="auto"
            )
            
            _self.device = model.device
            model.eval()
            
            print(f"Model '{_self.active_model_id}' berhasil dimuat ke {_self.device}.")
            return model, tokenizer
            
        except Exception as e:
            st.error(f"Gagal memuat model dari path '{_self.MODEL_PATH}'. Error: {e}")
            print(f"Error loading model: {e}")
            return None, None

    def predict_new_text(self, text_to_predict, model, tokenizer):
        print(f"Memprediksi teks: '{text_to_predict}'")

        try:
            inputs = tokenizer(
                text_to_predict,
                return_tensors="pt",
                max_length=512,
                truncation=True,
                padding=True
            )

            inputs = {key: value.to(model.device) for key, value in inputs.items()}

            with torch.no_grad():
                output = model.generate(
                    **inputs,
                    output_scores=True,
                    return_dict_in_generate=True,
                    max_new_tokens=8
                )

            logits = output.scores[0].squeeze() 
            probabilities = F.softmax(logits, dim=0)
            predicted_token_id = output.sequences[0, 1].item()
            prediction_string = tokenizer.decode(output.sequences[0], skip_special_tokens=True).strip().lower()
            confidence_score = probabilities[predicted_token_id].item()

            print(f"--> Hasil Prediksi: {prediction_string}")
            print(f"--> Skor Keyakinan: {confidence_score:.4f}")
            
            return prediction_string, confidence_score
            
        except Exception as e:
            print(f"Error saat prediksi: {e}")
            st.toast("Error saat melakukan prediksi.", icon="❌") 
            return None, None