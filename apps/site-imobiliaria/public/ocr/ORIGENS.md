# OCR local

- Tesseract.js 6.0.1: https://github.com/naptha/tesseract.js (Apache-2.0).
- Tesseract.js-core 6.1.2: dependência travada no lockfile, Apache-2.0. Worker e core são copiados do pacote instalado durante o build; licenças acompanham os arquivos.
- Português: https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0, arquivo por.traineddata, Apache-2.0.
- SHA-256 do modelo português: c4932b937207a9514b7514d518b931a99938c02a28a5a5a553f8599ed58b7deb.

Arquivos de OCR são públicos; documentos de clientes não entram nesta pasta. O aplicativo não consulta CDN durante a leitura; o texto reconhecido é apenas uma sugestão até a revisão humana.
