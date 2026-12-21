// Configuração da votação do Oscar da Família 2026 (página oscar/votacao/).
// As categorias, as turmas e os finalistas vêm do ../dados.js, o mesmo arquivo das indicações: aqui fica só o que é da votação.
// A votação abre quando o dados.js tiver fase: "votacao" e os finalistas em "indicados"; fecha quando a fase mudar ou no prazo abaixo.
// Antes disso: ?previa=1 mostra a votação com nomes de exemplo (nada é guardado) e ?teste=1 deixa votar em documentos de teste.
window.OSCAR_VOTACAO = {
  // Quando a votação fecha, com fuso de Brasília (ex.: "2026-12-28T22:00:00-03:00"). Com prazo aparece o cronômetro e,
  // quando ele zera, a página para de aceitar votos. null = sem cronômetro (fecha só quando a fase mudar no dados.js).
  prazo: "2026-12-26T23:59:00-03:00",
  // Ordem dos indicados na tela: "sorteio" = cada celular vê uma ordem sorteada (ninguém leva vantagem por aparecer primeiro);
  // "alfabetica" = ordem alfabética, igual para todos.
  ordem: "sorteio",
  // Quem vota: todos os nomes das turmas do dados.js aparecem para a pessoa tocar no próprio nome (quem não estiver na lista
  // escreve o nome). Aqui entra quem vota mas não concorre, ex.: { titulo: "Mais gente da família", nomes: ["Fulano", "Sicrana"] }.
  eleitores: [],
  // Título de uma turma na tela "Quem está votando?", quando o título do dados.js não serve para a família toda.
  // 19/dez: o Eduardo pediu para não usar "família do coração" (pode constranger os parentes do lado da irmã da vó).
  // "um" é o complemento que aparece quando um nome dessa turma se repete em outra.
  turmas: { coracao: { titulo: "Mais gente da família", um: "da família" } },
  // Nome que aparece embaixo de um nome curto, na lista de quem vota e nas cédulas (20/dez, nomes dados pelo Eduardo).
  // É só o que se vê na tela: o voto continua guardando "Vô" e "Vó", então a contagem e a lista "fora" não mudam.
  nomeCompleto: { "Vô": "Sebastião", "Vó": "Maria Martins" },
  // Personalidade do Ano (19/dez, decisão do Eduardo): a primeira fase é aqui, na última etapa do voto. Cada pessoa escolhe
  // UM nome entre todos os das turmas do dados.js, menos os de "fora". Os "finalistas" mais votados vão para a final em
  // papel, na noite da festa, e só são revelados lá (o apurar-votos.js diz quem são, depois que a votação fecha).
  // Em "fora", escreva o nome como aparece na lista de quem vota (o acento conta: "Vô" e "Vó" são duas pessoas).
  // A bebê não está em nenhuma turma, então não tem como ser escolhida; quem só vota (lista "eleitores") também não concorre.
  // "nota" é a frase que explica na tela quem ficou de fora. null no lugar de tudo = a pergunta some e a votação fica só com os blocos.
  personalidade: {
    titulo: "Personalidade do Ano",
    finalistas: 4,
    fora: ["Vô", "Vó"],
    nota: "O vô e a vó ficam fora de concurso nesta categoria. A bebê Maria Vitória não está na lista porque já tem algo especial para ela.",
    dica: "Quem mais marcou o ano da família em 2026.",
    explica: "É o prêmio principal da noite, e nele todo mundo concorre junto. Pense em quem foi a cara de 2026 na família: quem esteve presente, juntou as pessoas, ajudou, alegrou e deixou história para contar.",
  },
  // Detalhe que aparece embaixo do nome de um indicado, ex. o prato na Mão na Massa: { massa: { "Fulana": "pudim" } }.
  detalhes: {"massa":{"Fernanda":"tudo o que ela faz","Marilene":"doces e lasanha","Tia Maria":"bolinho de chuva","Weslene":"pão de queijo"}},
  // Explicação de cada prêmio para quem vota, só onde o texto do dados.js traz instruções que eram para a Academia
  // (escrever o prato, escolher entre Participação e Sobrenome). São os mesmos textos, sem essas instruções.
  explica: {
    agregado: "Concorrem genros, noras, cunhados, maridos, esposas, namorados e namoradas. Vence quem em 2026 mais virou \"de casa\": aparece nos encontros, participa do grupo, já entende as piadas internas e ajuda quando precisa.",
    participacao: "Para amigos que não são parentes. Este prêmio olha só para 2026: vale quem fez algo marcante neste ano, como aparecer num momento importante, ajudar numa hora difícil ou animar uma festa. Pode ganhar até quem conheceu a família há pouco.",
    sobrenome: "Para amigos que não são parentes. Este prêmio olha a história toda, não só 2026: é de quem está há tantos anos por perto que ninguém mais lembra que não é parente, tem lugar garantido na mesa e é chamado para tudo.",
    massa: "Pense em quem cozinha o prato que todo mundo espera nos almoços e nas festas: o doce que acaba primeiro, o tempero que ninguém consegue copiar, a receita que todo mundo pede.",
    brasa: "É quem acerta o ponto da carne, cuida da churrasqueira o dia inteiro sem reclamar e não deixa faltar nada no prato de ninguém.",
  },
  // Link que o botão "Chamar a família para votar" manda no WhatsApp.
  link: "https://drhayze.github.io/amigo-secreto/oscar/votacao/",
};
