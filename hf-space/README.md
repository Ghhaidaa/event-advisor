---
title: ASL Event Advisor
emoji: 💬
colorFrom: purple
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
license: apache-2.0
---

# أصل | ASL لمستشار الفعالية

هذي المساحة تشغّل نموذج **ASL-4B-v1** من SAAI ([saai-sa/ASL-4B-v1](https://huggingface.co/saai-sa/ASL-4B-v1))
بنسخته المضغوطة ([mradermacher/ASL-4B-v1-GGUF](https://huggingface.co/mradermacher/ASL-4B-v1-GGUF)، Q4_K_M) على خادم llama.cpp.

- الواجهة: `POST /v1/chat/completions` متوافقة مع OpenAI.
- الحماية: أضيفوا سرّ `LLAMA_API_KEY` في إعدادات المساحة، وحطوا نفس القيمة في Render باسم `ASL_API_KEY`.
- أول تشغيل يحمّل النموذج (حوالي 2.8GB)، فياخذ كم دقيقة.
- على المعالج المجاني الرد ياخذ تقريبًا من ٢٠ ثانية لدقيقتين حسب طول السؤال. لسرعة أعلى غيّروا العتاد إلى GPU من Settings → Space hardware (مدفوع).
