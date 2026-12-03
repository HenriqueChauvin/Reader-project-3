# Notas para continuar o desenvolvimento

Ao pedir melhorias numa conversa nova, envie esta pasta (ou o .zip) e diga o que quer mudar.

## Estado atual (v1.0)
- Biblioteca de PDFs (IndexedDB, banco "chauvin-reading" v1, stores `meta` e `files`), com capa, progresso, busca, renomear e remover.
- Leitor em duas páginas, capa sozinha, zoom, modo noturno, tela cheia, exclusão de páginas e exportação do PDF editado.
- Efeito opcional de virar página ("Folhear").
- Abertura animada.
- Abrir PDF pelo sistema (clique duplo / "Abrir com") via IPC: main.js -> preload.js -> gancho em app.js.
- pdf.js roda com worker real, carregado pelo protocolo app:// (main.js).

## Pendências combinadas
1. Metas de leitura: registrar sessões (data, páginas, tempo) num novo store e fazer tela de estatísticas.
2. Busca no texto com OCR: rodar em segundo plano (worker), guardar o texto por página, indexar uma vez por livro.
3. Separar app.js em módulos (db, biblioteca, leitor, estatísticas) ao adicionar o primeiro recurso novo.

## Cuidados
- Mudar o esquema do IndexedDB exige subir a versão em `indexedDB.open` e migrar em `onupgradeneeded`.
- Testar sempre com um PDF escaneado grande (JBIG2) além de um PDF com texto.
- A parte do Electron (main.js, instalador) não pôde ser executada no ambiente de desenvolvimento; o app em si foi testado num navegador com a mesma estrutura de arquivos.
