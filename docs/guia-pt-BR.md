# Como avaliar o PawPick

[Abrir os quatro perfis](https://pawpick.qzz.io/?demo=1) · [Filme aprovado de 2 min 52 s](https://pawpick.qzz.io/walkthrough) · [Legendas em português](../public/tour/pt-BR.srt) · [Galeria](gallery.md) · [Writeup em inglês](writeup.md)

O [site público](https://pawpick.qzz.io) exibe o vídeo com narração em inglês. O seletor do player oferece legendas em português brasileiro, inglês e malaio. O texto completo tem 43 trechos clicáveis. Também é possível escolher um dos 13 capítulos ou baixar o MP4 e as legendas.

A demo não exige conta, Gmail, Google OAuth nem IA paga. Os animais, as organizações, as verbas e os saldos iniciais são fictícios. As fotos foram geradas para o projeto. Nenhum pagamento é realizado.

## Siga dez centavos de ringgit

1. Em **EN**, escolha **Português (BR)**. Entre em **Explorar demo → Apoiador**. Troque de perfil no mesmo navegador para manter os lançamentos da sua demo. A página inicial fora da demo usa a comunidade compartilhada.
2. Escolha Milo deitado na grama. A ordem pode variar. Abra **Ver o crédito**. A GoodBowl passou de RM 500 para RM 499,90. O Happy Tails Haven recebeu RM 0,10 simulado para Milo, separado dos RM 724 iniciais.
3. Em **Visão do abrigo**, a foto da grama é B pela ordem de envio. Um voto ainda é insuficiente. Na simulação, escolha nove votos extras. Coloque três em A, depois dois. Com 3 a 7 o abrigo deve esperar. Com 2 a 8 pode testar B. A simulação não grava votos nem consome verba.
4. Use **Usar capa B → Criar cartaz → Baixar JPG** e confira **Ver campanha**. O abrigo decide manualmente. O [QR do exemplo](screenshots/milo-poster.jpg) abre a campanha pública de Milo sem revelar a edição privada.
5. Simule uma contribuição mensal de RM 25 e confira o lançamento em **Meu impacto**. O total de Milo chega a RM 749,10. É possível cancelar o plano e revogar o link de impacto, que omite as doações pessoais.
6. Em **Trocar perfil → Patrocinador**, confira um voto, uma pessoa e dez centavos no CSV. A contribuição direta preservou a verba. Como **Administrador**, investigue o alerta fictício de duplicatas. Em **Transparência**, confira os beneficiários e as hipóteses da projeção mensal.

Uma demo dura até 24 horas. Revogue os links de impacto antes de sair. Em rede compartilhada, use a troca de perfil para evitar o limite de 18 novas demos por IP a cada hora.

## Comece com um animal novo

Como abrigo, cadastre Pippa, uma gatinha de cinco meses, com meta de RM 125 para alimentação. Use os retratos sintéticos [A](../tests/fixtures/pippa-a.webp) e [B](../tests/fixtures/pippa-b.webp) nessa ordem. Como administrador, revise e aprove o perfil. Como patrocinador, crie uma campanha de RM 0,25 a RM 0,25 por escolha. Use **Testar como apoiador** e escolha uma foto. O crédito esgota a verba. Uma contribuição avulsa de RM 25 eleva o total para RM 25,25. A campanha e as fotos ficam na demo. O QR deste cartaz abre a página inicial.

## Como interpretar a evidência

- O [notebook público](https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover) usa 9.912 registros autorizados. O RMSE foi 20,81078 com Ridge e 20,81067 com a média. As 12 anotações manuais quase não distinguem o engajamento histórico. A análise opcional no dispositivo não altera os votos nem a fila.
- Em [1.024 grupos simulados independentes](modeling.md), a fila que atende primeiro os pares menos votados passou de 30,16% para 40,50% de cobertura com 240 votos para 24 pares. O erro entre recomendações passou de 2,52% para 2,78% e chegou a 9,18% com preferências próximas. Planeje o momento da revisão. Não há evidência de aumento nas doações.
- As [projeções por mil usuários](impact-and-costs.md) vão de RM 0 sem verba nem doações a RM 900 no cenário de planejamento, com 5.000 escolhas financiadas e 20 doações de RM 20. Com menos participação, RM 160. A infraestrutura pode custar US$ 0 adicionais dentro das cotas gratuitas para protótipos elegíveis. Tráfego alto pode interromper o serviço.
- Os [testes](verification.md) exercitaram os quatro perfis sem login e verificaram o isolamento dos dados. A confirmação e a recuperação de conta foram testadas com uma identidade sintética. O teste não enviou e-mails. O [guia de segurança](security.md) descreve os limites.
- Consulte o [código público](https://github.com/Creatixpy/PawPick-AI-Fur-Good), a [metodologia](modeling.md), os [créditos](provenance.md) e os [requisitos da competição](release-review.md). A estimativa de custo inclui o filme de 73 MB e separa o tráfego do site, o tráfego de origem e a saída do Supabase.
