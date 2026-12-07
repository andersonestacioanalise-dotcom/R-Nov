# ✨ Novelinha AI Studio

App web para criar novelinhas animadas com IA em 6 passos: História → Personagens → Roteiro → Cenas → Episódio → Exportar.
Stack: Node.js 18+ / Express no backend, JavaScript puro no frontend (sem build), projetos salvos em `data/db.json`.

## Instalação
```bash
npm install
cp .env.example .env     # preencha as chaves
npm start                # http://localhost:3000
```

## Exportar vídeo MP4
O passo 6 monta um MP4 1080×1920 (H.264, CRF 18, AAC 192k) com as imagens das cenas + o áudio gerado. Requer **FFmpeg** instalado no servidor:
`sudo apt install ffmpeg` (Linux) · `brew install ffmpeg` (Mac) · `winget install ffmpeg` (Windows). No Render/Railway, use um Dockerfile com `apt-get install -y ffmpeg`.
Limite atual: imagens estáticas em sequência, sem legendas animadas nem transições (próximo passo natural).

## Configurar as IAs (`.env`)
| Recurso | Variáveis | Onde obter |
|---|---|---|
| Texto (histórias, roteiros, legendas) | `ANTHROPIC_API_KEY`, `AI_TEXT_MODEL` | console.anthropic.com |
| Imagens (personagens e cenas 9:16) | `OPENAI_API_KEY`, `IMAGE_MODEL` | platform.openai.com |
| Voz | `ELEVENLABS_API_KEY`, `VOICE_MALE_ID`, `VOICE_FEMALE_ID` | elevenlabs.io |

Sem a chave, o botão correspondente fica desabilitado e a API devolve erro 501 explicando o que falta. Nada é simulado.
As chaves ficam só no servidor (`server/ai.js`); o navegador nunca as vê. Para trocar de provedor, edite apenas esse arquivo.

## Publicação (Render, Railway ou Fly.io)
1. Suba o código para o GitHub (`.env` e `data/db.json` já estão no `.gitignore`).
2. Crie um Web Service Node: build `npm install`, start `npm start`.
3. Cadastre as variáveis do `.env` no painel do serviço.
4. Adicione um disco persistente montado em `data/` (ou migre para Postgres).

## Antes de vender (próximos passos)
- Login por usuário (hoje o app não tem contas: qualquer um com o link vê todos os projetos).
- Banco de dados real e armazenamento de imagens em disco/S3 (hoje vão em base64 no JSON).
- Limite de uso por usuário e cobrança (Stripe/Mercado Pago), pois cada geração custa API.
- Vídeo mais rico: transições, zoom (Ken Burns), legendas queimadas e uma fila de renderização (hoje o MP4 é gerado na hora, pode demorar).
