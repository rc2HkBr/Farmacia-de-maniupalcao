# Farmácia Colatto · vídeo institucional (HyperFrames)

Vídeo de 60 s para apresentar a Colatto e o site, em 16:9 e 9:16, com cortes de 30 s e 15 s.
É uma **prévia local para aprovação**: nada foi publicado nem enviado. O selo "Prévia para aprovação" fica no canto até a farmácia confirmar os pontos pendentes.

## Entregáveis

| Arquivo | O que é |
|---|---|
| `renders/colatto-60s-9x16.mp4` · `colatto-60s-16x9.mp4` | 60 s, 1080×1920 e 1920×1080, H.264, 30 fps |
| `renders/colatto-30s-9x16.mp4` · `colatto-30s-16x9.mp4` | Corte de 30 s |
| `renders/colatto-15s-9x16.mp4` · `colatto-15s-16x9.mp4` | Corte de 15 s |
| `renders/capa-9x16.png` · `capa-16x9.png` | Capas |
| `roteiro.md` | Roteiro e narração por versão |
| `storyboard.md` | Cena a cena, nos dois formatos |
| `legendas/colatto-{60,30,15}s.srt` / `.vtt` | Legendas pt-BR, sincronizadas com as cenas (também vão embutidas no vídeo) |
| `narracao/*.txt` | Texto de cada trecho de narração |
| `assets/audio/trilha-*.wav` | Trilha instrumental original, provisória |
| `composicoes/*/index.html` | Código das composições (uma pasta por versão) |
| `index.html` | Versão principal (60 s, 9:16), para abrir no Studio |

## Pendências antes da versão final

1. **Narração**: ainda não gravada. O TTS local (Kokoro) precisa de `pip`, que não está instalado nesta máquina. Veja "Narração" abaixo. Os vídeos atuais têm trilha e legendas, sem voz.
2. **Dados da tela final**: confirmar com a farmácia o endereço do site (`farmaciacolatto.com.br`, vindo de `brand.domain`), **Rua São José, 768, Centro** e **WhatsApp (38) 99826-9950**. Ajuste em `tools/script-data.mjs` (`contact`).
3. **Direito de uso da fachada**: `assets/brand/colatto-fachada.webp` é a foto usada no site. Confirmar se é da farmácia ou se há autorização.
4. **Trilha**: a atual é original, sintetizada por `tools/make-music.py`, sem samples nem licença de terceiros. Se a farmácia preferir música licenciada, troque os arquivos `assets/audio/trilha-*.wav`.
5. **Cenas reais da equipe e do preparo**: não há material autorizado. A cena 2 usa texto animado. As cenas de preparo aparecem só dentro da gravação do site, com o aviso "vídeos de preparo ilustrativos".
6. Depois de confirmar tudo, mude `contact.preview` para `false` (tira o selo) e renderize de novo.

## O que o vídeo mostra (e o que evita)

- Gravação real do site local (`CLIENT=colatto`), em tela de celular 390×844: home, departamento Florais e homeopatia, botão **Enviar receita**, formulário vazio, **Como preparamos** e Nossa loja.
- Nenhum formulário é preenchido ou enviado. Não aparecem dados de clientes.
- A gravação usa relógio fixo em horário comercial (terça, 10h), para a barra do topo não mostrar "Fechado" só porque foi gravada à noite. Usa também `prefers-reduced-motion`, para o carrossel ficar parado no destaque do botão Enviar receita.
- Ficaram fora: o texto "resposta em até 1 dia útil" (prazo não confirmado), prateleiras de emagrecimento, depoimentos, registro profissional e selos.
- Fotos de produto do site são de banco (Unsplash) e não aparecem como se fossem da farmácia.

## Margens

- 16:9: margens de 150 px nas laterais; legendas a 84–110 px da borda de baixo.
- 9:16: títulos, legendas e selos ficam dentro da área segura de TikTok, Instagram Reels e YouTube Shorts (de 288 a 1248 px na altura e de 120 a 888 px na largura; abaixo de 840 px, só até 780 px). `npx hyperframes check composicoes/video-60-9x16` confere isso. O único aviso esperado é o selo "Prévia para aprovação", que sai da versão final.

## Como refazer

Pré-requisitos: Node 22, ffmpeg e Google Chrome em `/usr/bin/google-chrome`. As dependências estão em `package.json` (`npm install`).

```bash
# 1. (se o site mudou) gravar de novo a navegação, com o site local rodando na porta 5241
CLIENT=colatto npx vite --port 5241          # na raiz do projeto, em outro terminal
node tools/record-site.mjs                   # dentro de hyperframes-video/

# 2. trilha provisória (já gerada)
python3 tools/make-music.py

# 3. narração (opcional, veja abaixo)
bash tools/make-voice.sh pf_dora

# 4. gerar composições, legendas e renderizar tudo
bash tools/render-all.sh
bash tools/render-all.sh 60-9x16             # só uma versão
```

Texto, tempos e contatos ficam em `tools/script-data.mjs`. `tools/build.mjs` gera as composições (`composicoes/`), as legendas e os textos de narração; não edite os HTML gerados à mão.
Para ver no Studio: `npx hyperframes preview --background`.

## Narração

O HyperFrames gera voz local com o Kokoro (vozes pt-BR: `pf_dora`, feminina, e `pm_alex`, masculina). Para instalar no Ubuntu:

```bash
sudo apt install python3-pip python3.14-venv
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
mkdir -p ~/.hf-colatto && chmod 700 ~/.hf-colatto
HYPERFRAMES_CACHE_DIR=~/.hf-colatto bash tools/make-voice.sh pf_dora
bash tools/render-all.sh
```

A pasta `~/.hf-colatto` guarda os modelos do Kokoro. O HyperFrames recusa cache em pastas que outros usuários podem escrever, por isso ela é privada (`chmod 700`).

Com `assets/audio/vo/<cena>.wav` presentes, o build coloca cada fala no início da legenda da cena e baixa a trilha para 32%. Se preferir locutor humano, grave um arquivo por trecho de `narracao/*.txt`, com os mesmos nomes. Confira se cada fala cabe na cena (a duração de cada uma está em `roteiro.md`).
