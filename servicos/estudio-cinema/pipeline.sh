#!/usr/bin/env bash
# Uso: pipeline.sh projeto.skp planos.json roteiros_dir [amostras]
# Etapas: 1) SKP->GLB fiel  2) inventário + manifesto de fidelidade  3) render dos planos
#         4) locução (se o roteiro tiver falas)  5) montagem por canal  6) conferência (reprova = código 1)
set -euo pipefail
SKP=$1; PLANOS=$2; ROTEIROS=$3; AMOSTRAS=${4:-20}
T=${ESTUDIO_DIR:-/trabalho}; A=/app/scripts
mkdir -p "$T/modelo" "$T/final/quadros" "$T/saida" "$T/audio"
node "$A/skp_para_glb.mjs" "$SKP" "$T/modelo/modelo_rico.glb"
node "$A/inventario.mjs" "$SKP" "$T/modelo"
python3 "$A/manifesto.py" "$T/modelo/inventario.json" "$T/final/manifesto.json"
blender -b --python "$A/render_blender.py" -- --glb "$T/modelo/modelo_rico.glb" --planos "$PLANOS" \
  --saida "$T/final/quadros" --amostras "$AMOSTRAS" --escala 1.0 ${GPU:+--gpu}
falhou=0
for r in "$ROTEIROS"/*.json; do
  canal=$(basename "$r" .json)
  if python3 -c "import json,sys;sys.exit(0 if json.load(open('$r')).get('falas') else 1)"; then
    python3 "$A/locucao.py" "$r" "$T/audio/locucao_${canal}.wav"
  fi
  python3 "$A/compor.py" "$r" "$T/final/quadros" "$T/saida"
  mp4="$T/saida/$(python3 -c "import json;print(json.load(open('$r'))['arquivo'])")"
  python3 "$A/qualidade.py" "$mp4" "$r" "$T/final/manifesto.json" "$T/final/quadros" "$canal" || falhou=1
done
exit $falhou
