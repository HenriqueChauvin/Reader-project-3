# Chauvin Reading: projeto

## Gerar o instalador (Windows, Mac ou Linux)

1. Instale o Node.js (versão LTS) em https://nodejs.org
2. Abra um terminal **dentro desta pasta** (no Windows: abra a pasta, clique na barra de endereço, digite `cmd` e Enter).
3. Rode, uma vez:

       npm install

4. Para testar o app sem instalar:

       npm start

5. Para gerar o instalador:

       npm run dist

O instalador aparece na pasta `dist/`:
- Windows: `Chauvin Reading Setup 1.0.0.exe`
- Mac: `.dmg` (só dá para gerar num Mac)
- Linux: `.AppImage`

Observações:
- O instalador de cada sistema deve ser gerado nesse mesmo sistema. Alternativa sem instalar nada: suba esta pasta num repositório do GitHub, vá em Actions > "Gerar instaladores" > Run workflow e baixe os arquivos prontos.
- Se aparecer erro de "symbolic link" no Windows, abra o terminal como Administrador ou ative o Modo Desenvolvedor do Windows e rode de novo.
- O Windows pode avisar "editor desconhecido" ao instalar, porque o instalador não é assinado. É esperado.
- Depois de instalado, o Chauvin Reading aparece em "Abrir com" nos PDFs. Para torná-lo o padrão: botão direito num PDF > Abrir com > Escolher outro aplicativo > Chauvin Reading > Sempre.
- A biblioteca fica guardada na pasta de dados do app, no seu usuário. Ela sobrevive a atualizações do app.

## Estrutura

    main.js        janela do app, abertura de PDFs pelo sistema
    preload.js     ponte segura entre o sistema e a página
    src/index.html tela
    src/styles.css visual
    src/app.js     toda a lógica (biblioteca, leitor, efeito de folhear)
    src/boot.js    carrega as bibliotecas da pasta vendor
    src/vendor/    pdf.js, pdf-lib e arquivos de apoio (não editar)
    build/icon.png ícone do app
