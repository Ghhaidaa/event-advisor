# خادم نموذج «أصل | ASL» (saai-sa/ASL-4B-v1) على مساحة Hugging Face
# نستخدم llama.cpp الرسمي مع نسخة GGUF المضغوطة Q4_K_M (حوالي 2.8GB) عشان يشتغل على معالج المساحة المجانية.
# الواجهة متوافقة مع OpenAI: POST /v1/chat/completions
FROM ghcr.io/ggml-org/llama.cpp:server

# مكان تحميل النموذج (قابل للكتابة داخل المساحة)
ENV LLAMA_CACHE=/tmp/llama-cache
# كلمة سر الخادم: أضيفوها في Settings → Variables and secrets باسم LLAMA_API_KEY
# (llama-server يقرأها تلقائيًا ويرفض أي طلب بدونها)

EXPOSE 7860
# --jinja: يستخدم قالب المحادثة الأصلي للنموذج
# --reasoning-budget 0: يطفي وضع التفكير (حسب بطاقة النموذج، التفكير يتحكم فيه القالب أو الخادم)
# --no-mmproj: نص فقط، بدون ملفات الصور، عشان نوفر الذاكرة
CMD ["-hf", "mradermacher/ASL-4B-v1-GGUF:Q4_K_M", "--host", "0.0.0.0", "--port", "7860", \
     "-c", "8192", "-np", "1", "--jinja", "--reasoning-budget", "0", "--no-mmproj", "--alias", "saai-sa/ASL-4B-v1"]
