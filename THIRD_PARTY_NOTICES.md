# Third-Party Models & Attributions

GuitareNeon runs two compact open-source Music Information Retrieval (MIR) neural models locally in the browser and Tauri Desktop app via `onnxruntime-web` (MIT License):

## 1. CREMA Structured Chord Recognition Model (`public/models/crema_chords.onnx`)
- **License**: BSD 2-Clause License
- **Paper & Citation**:
  > Brian McFee, Juan Pablo Bello. *"Structured training for large-vocabulary chord recognition."* Proceedings of the 18th International Society for Music Information Retrieval Conference (ISMIR), Suzhou, 2017.
- **Original repository**: https://github.com/bmcfee/crema (Copyright © 2017, Brian McFee)
- **ONNX conversion**: https://huggingface.co/thebluescreen/crema-chords-onnx

## 2. LinkSeg 7-Class Music Structure Model (`public/models/linkseg_7c.onnx`)
- **Model Weights License**: Creative Commons Attribution 4.0 International (CC-BY 4.0 — https://creativecommons.org/licenses/by/4.0/)
- **Port / Preprocessing Code License**: MIT License
- **Paper & Citation**:
  > M. Buisson, B. McFee, S. Essid. *"Using Pairwise Link Prediction and Graph Attention Networks for Music Structure Analysis."* ISMIR, 2024.
- **Original repository**: https://github.com/morgan76/LinkSeg
- **ONNX port**: https://github.com/elicwhite/LinkSeg-web & https://huggingface.co/elicwhite/linkseg-7c-onnx
