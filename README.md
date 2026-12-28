# R36SHome v1.4 — GitHub Pages Edition

Portal em português para divulgar e organizar ports, jogos, temas e ferramentas do R36S.
O catálogo contém as postagens cadastradas pelo administrador. Não há postagens fictícias ou arquivos de jogos incluídos.

## Teste offline

1. Extraia o ZIP.
2. Abra index.html em um navegador moderno.
3. Abra admin.html (ou clique em "Painel de postagens" no rodapé).
4. Cadastre o título, a categoria, o sistema, a versão, o tamanho, a descrição, a imagem de capa, as instruções e o link de download.
5. Clique em "Salvar postagem". É possível editar e excluir as postagens no painel.
6. Clique em "Exportar catálogo"; salve o arquivo posts.js na mesma pasta, substituindo o arquivo anterior.
7. Recarregue index.html para conferir o resultado.
   
Os favoritos e os rascunhos são locais ao navegador. Exporte o catálogo regularmente como backup. A navegação offline funciona sem servidor; links e imagens hospedadas em serviços externos precisam de internet.

## Primeira publicação no GitHub Pages

1. Crie um repositório público chamado r36shome.github.io na sua conta do GitHub (para hospedagem no plano gratuito).
2. Envie os arquivos extraídos para a raiz da branch main, incluindo a pasta assets. O arquivo index.html deve ficar na raiz, não dentro de outra pasta.
3. No repositório, acesse Settings > Pages.
4. Em Build and deployment, selecione Deploy from a branch.
5. Escolha main e /(root), depois Save.
6. Aguarde a implantação e abra a URL exibida pelo GitHub Pages.
7. O site será https://r36shome.github.io/ e o painel será https://r36shome.github.io/admin.html.

Documentação oficial: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Banners da página inicial (v1.4)

O carrossel apresenta três destaques (ports, Pocket Native 3DS e ferramentas), com troca de slides a cada sete segundos, controles manuais e suporte a gestos no celular. A reprodução para ao interagir com os controles, pausar o carrossel ou ocultar a página; quem prefere movimento reduzido pode navegar manualmente.

Os banners são arquivos WebP locais em `assets/`. Para alterar as artes ou os textos, edite os slides no `index.html`; os estilos e o comportamento ficam em `hero-slider.css` e `hero-slider.js`.

## Gerenciamento de postagens (v1.3)

- O painel consulta o catálogo público na API do GitHub ao abrir, ao retornar à aba e periodicamente enquanto visível, sem token para leitura.
- Use **Sincronizar agora** para atualizar manualmente. O modo offline continua disponível.
- Os indicadores distinguem publicações confirmadas no GitHub, novos rascunhos, alterações pendentes, exclusões pendentes e conflitos.
- Rascunhos locais são preservados. Se a mesma postagem mudar no GitHub e no rascunho, compare as versões e escolha manter o rascunho ou usar o GitHub antes de publicar. Alterações em postagens distintas são combinadas.
- O sistema **ArcherOS** está disponível no site e no painel; rascunhos e catálogos com a nomenclatura anterior são convertidos automaticamente.
- A categoria **Pocket Native 3DS** está disponível no catálogo público e no formulário.
- A confirmação de publicação se refere ao commit no GitHub; a atualização do Pages pode levar alguns minutos.

## Publicação direta (recomendada)

1. Acesse o painel em https://r36shome.github.io/admin.html e salve suas postagens.
2. Crie um token fine-grained em https://github.com/settings/personal-access-tokens/new, escolha o repositório R36SHome/r36shome.github.io (somente ele), defina uma expiração curta e conceda Contents: Read and write. Essa permissão alcança o conteúdo do repositório, não apenas posts.js.
3. Clique em Publicar no GitHub. Cole o token exclusivamente no formulário HTTPS do painel e clique em Enviar e publicar.
4. O painel consulta a versão remota de posts.js, impede sobrescrita quando a versão mudou, e envia um commit somente desse arquivo.
5. Depois que o GitHub Pages terminar a implantação, as postagens aparecerão no site.

O token não é salvo pelo código do painel. Não compartilhe o token em mensagens ou arquivos públicos. Revogue-o no GitHub caso haja suspeita de exposição. O painel exige o token a cada envio.

## Deste ponto em diante: publicação manual (alternativa)

1. Abra admin.html no site publicado.
2. Crie ou edite as postagens no painel.
3. Clique em Exportar catálogo. Guarde o arquivo baixado como posts.js.
4. Clique em Abrir GitHub (configurado para R36SHome/r36shome.github.io) ou abra seu repositório.
5. Use Add file > Upload files, envie o novo posts.js à raiz e confirme o commit.
6. Após a implantação do GitHub Pages, as alterações aparecerão para os visitantes.

Não é preciso enviar novamente todos os arquivos. Para remoções e edições, repita o mesmo processo.

## Segurança e alcance

- GitHub Pages hospeda arquivos estáticos. Não existe um servidor administrativo com login próprio.
- Qualquer visitante pode acessar a interface local do painel, mas não pode alterar o conteúdo público sem a permissão de escrita do GitHub.
- A publicação direta pede um token fine-grained a cada envio, exclusivamente no painel HTTPS, e usa a API do GitHub. O token não é gravado pelo aplicativo em localStorage, posts.js ou código público. A publicação manual permanece disponível sem token no painel. O commit no GitHub é o ato de publicar.
- Posts.js é o catálogo público completo; para evitar sobrescrever conteúdo atualizado em outro navegador, recarregue a versão publicada antes de editar. Faça backups.
- Imagens de capa enviadas pelo formulário são comprimidas e embutidas no catálogo. Para catálogos grandes, use URLs de imagens públicas que você tem direito de utilizar, evitando limites de armazenamento e de upload.
- Hospede somente arquivos e links que você tem autorização para distribuir.

## Estrutura

- index.html: página pública
- admin.html: painel de postagens
- app.js / style.css: site público
- admin.js / admin.css: painel
- catalog.js: validação e utilitários de dados
- posts.js: catálogo público; é o único arquivo que precisa ser atualizado ao postar
- assets/hero.webp: banner
- .nojekyll: configuração para GitHub Pages

- github-publish.js: integração direta com a API de conteúdo do GitHub.
