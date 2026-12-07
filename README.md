# Novelinha AI Studio

Plataforma web para criar **novelinhas de desenho animado com IA** para TikTok, Reels e Shorts:
história → personagens → roteiro → cenas 9:16 → episódio → materiais para publicar.

## O que o app faz (e o que NÃO faz)

| Módulo | Faz | Depende de API externa? |
|---|---|---|
| Histórias | Gera história com começo/meio/fim, ganchos, títulos virais, episódios e continuação | Sim (texto) |
| Personagens | Elenco com ficha, descrição visual fixa e imagem de referência | Texto + imagem |
| Roteiros | Cenas, falas, narração, emoção/expressão, prompt de imagem por cena | Sim (texto) |
| Cenas | Prompt final (personagens + estilo 2D/3D/cartoon/anime + 9:16) e geração de imagem | Imagem (os prompts funcionam sem API) |
| Episódios | Linha do tempo, reordenar cenas, duração 30 s–3 min, abertura, encerramento, cliffhanger | Texto (a montagem é manual) |
| Vozes | Falas por personagem, interpretação, voz fem./masc./neutra, áudio por fala | Áudio (copiar texto funciona sem API) |
| Viral | Legendas TikTok/Instagram, títulos, hashtags, descrição YouTube, chamadas | Sim (texto) |
| Projetos | Salvar, renomear, duplicar, importar/exportar .json, histórico | Não |
| Exportar | Pacote .zip (textos + imagens) e arquivos individuais | Não |

**Limites honestos**

- **Não renderiza vídeo.** Entrega roteiro, imagens 9:16, falas/áudios e legendas; o vídeo final é montado em um editor (CapCut, VN, DaVinci…).
- **Consistência visual é por prompt**: a descrição fixa de cada personagem é injetada em toda cena. Isso melhora muito, mas modelos de imagem não garantem rostos idênticos. Para consistência mais rígida seria preciso um modelo com referência de imagem/LoRA (não incluído).
- **Sem contas, banco de dados ou pagamentos.** Os projetos ficam no navegador do usuário (localStorage + IndexedDB para imagens). Limpar os dados do navegador apaga tudo; use *Projetos → .json* para backup.
- Sem chave de API, os botões de IA avisam que a integração não está configurada (nada é simulado). Tudo pode ser escrito à mão.

## Instalação

Requisitos: Node.js 20+.

```bash
npm install
cp .env.example .env.local     # preencha as chaves que for usar
npm run dev                    # http://localhost:3000
```

Produção local: `npm run build && npm start`.

## Configurar a IA (variáveis de ambiente)

Todas as chaves ficam **só no servidor** (rotas `/api/ai/*`). O módulo de configuração usa `server-only`, então importá-lo no cliente quebra o build. Verifiquei que a chave não aparece no bundle do navegador. A tela **Configurações** mostra o que está ativo, sem revelar chaves.

Mínimo para tudo funcionar com **um só provedor**: `OPENAI_API_KEY` (texto + imagem + voz).

| Recurso | Opção A | Opção B |
|---|---|---|
| Texto | `ANTHROPIC_API_KEY` (+ `ANTHROPIC_MODEL`) | `OPENAI_API_KEY` (+ `OPENAI_TEXT_MODEL`, `OPENAI_BASE_URL` p/ APIs compatíveis) |
| Imagem | `OPENAI_API_KEY` (`gpt-image-1`, 1024×1536) | `REPLICATE_API_TOKEN` (9:16 nativo, ex.: `flux-schnell`) |
| Voz | `OPENAI_API_KEY` (TTS) | `ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_FEMALE/MALE` (Voice IDs do seu painel) |

Use `TEXT_PROVIDER`, `IMAGE_PROVIDER` e `AUDIO_PROVIDER` para escolher quando houver mais de uma chave. Detalhes em `.env.example`.

Confira nomes de modelos, preços e disponibilidade (ex.: acesso ao `gpt-image-1`) no painel de cada provedor: eles mudam com o tempo.

### Proteja seus créditos

Se publicar na internet, defina **`APP_ACCESS_CODE`**. Sem o código (informado em *Configurações*), as rotas de IA respondem 401. Há também limite por IP (texto 30/min, imagem 12/min, voz 40/min), mas ele é em memória e por instância: é uma proteção básica, não um substituto de autenticação real.

## Publicação

### Vercel (mais simples)
1. Suba o projeto para um repositório no GitHub.
2. Em vercel.com → *Add New Project* → importe o repositório (Next.js é detectado sozinho).
3. *Settings → Environment Variables*: cadastre as variáveis do `.env.example` que for usar (inclua `APP_ACCESS_CODE`).
4. *Deploy*. Alterou variáveis depois? Faça um novo deploy.

A geração de roteiros e imagens pode levar dezenas de segundos; as rotas pedem `maxDuration = 60`. Confira o limite de duração do seu plano da Vercel e, se for menor, use outra hospedagem (Docker abaixo).

### Docker (VPS, Railway, Render, Fly.io…)
```bash
docker build -t novelinha-ai-studio .
docker run -p 3000:3000 --env-file .env.local novelinha-ai-studio
```
As chaves entram só em tempo de execução, nunca na imagem.

## Arquitetura

```
src/
  app/
    (app)/…            telas: início, criar (fluxo guiado), histórias, personagens,
                       roteiros, cenas, episódios, vozes, viral, projetos, configurações
    api/ai/{text,image,audio,status}/route.ts   proxies de IA (chaves no servidor)
  components/
    ui.tsx             Button, Card, Field, OptionCards, Badge… (reutilizáveis)
    app-shell.tsx      menu lateral (desktop) + gaveta (celular)
    features/          um painel por funcionalidade + wizard + dashboard
  lib/
    ai/                config, guard (acesso + rate limit), provedores, prompts (servidor)
    store.tsx          estado dos projetos + autosave   media.ts  imagens (IndexedDB)
    normalize.ts       valida/corrige o JSON devolvido pela IA
    image-prompts.ts   monta o prompt final com personagens + estilo
    export.ts          textos e .zip de exportação
```

Decisões: os **prompts ficam no servidor** e a API recebe só `{task, input}`, então a rota não vira um "proxy aberto" para qualquer pedido à IA. O JSON da IA passa por normalizadores antes de entrar no projeto.

## Próximos passos para virar SaaS comercial

Não incluídos: login, banco de dados (sincronizar projetos entre dispositivos), cobrança/créditos por usuário (Stripe/Mercado Pago), fila de geração e armazenamento de imagens na nuvem. Sem login e controle de uso por usuário, não ofereça o app publicamente com suas chaves além do `APP_ACCESS_CODE` compartilhado.

Respeite os termos de uso dos provedores e as regras de cada rede social (ex.: sinalização de conteúdo gerado por IA).
