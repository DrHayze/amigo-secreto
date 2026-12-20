// Fonte única do Oscar da Família 2026: as mesmas categorias servem para as indicações e, depois, para a votação.
window.OSCAR = {
  edicao: 2026,
  // "indicacoes" agora. Depois: "encerrado" (indicações fechadas), "votacao" e, no fim, "fim" (votação fechada). Mesmo link.
  // Prévia da votação a qualquer momento: ?previa=votacao (nomes de exemplo, nada é guardado).
  fase: "encerrado",
  academicos: ["Gabriel", "Fernanda", "William", "Geovana", "Weslene", "Cristiane"],
  // Link pessoal de cada acadêmico (?a=código). Aqui fica só o resumo (hash) do código; os códigos ficam com o Eduardo.
  links: {
    "094c52f218850ac82a3920b8": "Gabriel",
    "12916cb084a89f1793304dce": "Fernanda",
    "620dae6a82a93c4913e4741f": "William",
    "758cdc7ec85c5d0d81ea80e9": "Geovana",
    "d63dd0fa3472fe0bf8489f7d": "Weslene",
    "90736ea164aa43bb6e8cfd2e": "Cristiane",
  },
  lembrete: "Lembrete: em cada categoria, pelo menos 1 nome do seu núcleo.",
  // Regras das indicações (Eduardo, 16/dez): só tocando nos nomes da lista ("outro nome" só para exceção);
  // cada acadêmico escolhe até "escolhas" nomes por categoria e os "finalistas" mais citados vão para a votação.
  // Categorias com pouca gente têm números próprios. "prazo": quando as indicações fecham, com fuso de Brasília
  // (ex.: "2026-12-20T22:00:00-03:00"); com prazo aparece o cronômetro. null = sem cronômetro.
  escolhas: 3,
  finalistas: 4,
  prazo: null,
  // Rodada da versão de teste (?teste=1). Para zerar os testes, suba este número: o site passa a gravar em
  // documentos de teste novos e o painel e a contagem leem só a rodada atual (o banco não deixa apagar).
  // 16/dez: o Eduardo pediu "resete todos os testes" -> rodada 2. 17/dez: "reinicie todas as respostas" -> rodada 3.
  rodadaTeste: 3,
  // Só contam as indicações enviadas a partir deste momento (17/dez: "reinicie todas as respostas, vai começar a valer agora").
  // As fichas anteriores continuam guardadas no banco (ele não deixa apagar), mas o site, o painel e a contagem ignoram.
  // Cópia de tudo o que existia: oscar-da-familia/backup-antes-de-zerar-2026-12-17/. Para desfazer, apague esta linha.
  valeDesde: "2026-12-17T18:00:00-03:00",
  // Quem pode ser indicado: nomes de cada turma (lista do Eduardo, 16/dez). Se as listas ficarem vazias,
  // a aba "Quem pode ser indicado" e os atalhos de nomes somem do site. "um" diferencia nomes repetidos
  // entre turmas; "rotulo" troca esse complemento para um nome (Victor primo e Victor namorado da Maria Eduarda
  // aparecem juntos como "Victor (primo)" e "Victor (da Maria Eduarda)").
  turmas: {
    primos:    { titulo: "Primos e primas", um: "primo", nomes: ["Eduardo", "Maria Clara", "Gabriel", "João Paulo", "Jordana", "Maria Eduarda", "Ana Júlia", "Victor", "Geovana", "Vanessa"] },
    tios:      { titulo: "Tios e tias", um: "tio", nomes: ["Fernanda", "Wesley", "Weslene", "Ronivaldo", "Wellington", "Ana Paula", "William", "Alessandra", "Uesclei", "Ângela", "Tio Dimas", "Tia Maria", "Marilene", "Divino"] },
    agregados: { titulo: "Agregados", um: "agregado", rotulo: { "Victor": "da Maria Eduarda" }, nomes: ["Louizy", "Luiz Felipe", "Victor", "Vitor Hugo"] },
    avos:      { titulo: "Vô e vó", um: "vô ou vó", menos: "o vô e a vó", nomes: ["Vô", "Vó"] },
    amigos:    { titulo: "Amigos da família", um: "amigo", nomes: ["Cristiane", "Ericke", "Waldir", "Glória", "Joaquim"] },
    coracao:   { titulo: "Família do coração", um: "família do coração", nomes: ["Elaine", "Geovana (neta do tio Dimas)"] },
  },
  // "podem" (no bloco ou na categoria) diz de quais turmas saem os nomes que podem ser indicados.
  // Em cada categoria, "indicados" recebe os finalistas quando a votação abrir.
  blocos: [
    { id: "primos", titulo: "Bloco dos Primos", emoji: "🌟", podem: ["primos"],
      desc: "Concorrem os primos e as primas, os netos do vô e da vó.",
      cats: [
        { id: "orgulho", titulo: "Orgulho do Ano", dica: "O primo ou a prima que mais deu orgulho à família neste ano.", explica: "Pense no que aconteceu em 2026: formatura, aprovação na escola, no vestibular ou num concurso, emprego novo, promoção, medalha no esporte, um projeto que deu certo ou uma atitude bonita que todo mundo comentou. Vale conquista grande ou pequena. O que conta é o quanto a família vibrou junto.", indicados: ["Eduardo", "Gabriel", "Jordana", "Maria Eduarda"] },
        { id: "comediante", titulo: "Comediante do Ano", dica: "O primo ou a prima que mais fez a família rir.", explica: "As piadas, as imitações, as histórias contadas do jeito dele, as figurinhas e os áudios no grupo, aquele comentário na hora certa que faz a mesa inteira gargalhar. É o primeiro nome que vem à cabeça quando alguém diz: \"esse aí é muito engraçado\".", indicados: ["Eduardo", "Gabriel", "Maria Clara", "Victor"] },
        { id: "coringa", titulo: "Primo Coringa", dica: "O primo ou a prima que topa tudo e se encaixa em qualquer turma.", explica: "É quem você chama e ele vai: ajuda na mudança, vai no programa de última hora, brinca com a criançada, conversa com os mais velhos e se dá bem com todo mundo. Não precisa ser o mais animado; precisa ser o mais disponível e o que combina com qualquer grupo.", indicados: ["Ana Júlia", "Gabriel", "Maria Eduarda", "Victor"] },
      ] },
    { id: "escolha", titulo: "Família por Escolha", emoji: "🤝",
      desc: "Concorrem os agregados, os amigos e a família do coração.",
      cats: [
        { id: "agregado", titulo: "Agregado do Ano", podem: ["agregados"], escolhas: 2, finalistas: 3, dica: "Quem entrou na família pelo casamento ou namoro e mais se enturmou neste ano.", explica: "Concorrem genros, noras, cunhados, maridos, esposas, namorados e namoradas. Vence quem em 2026 mais virou \"de casa\": aparece nos encontros, participa do grupo, já entende as piadas internas e ajuda quando precisa. Amigos que não são parentes não entram aqui: eles concorrem nas duas categorias seguintes.", indicados: ["Louizy", "Luiz Felipe", "Victor", "Vitor Hugo"] },
        { id: "participacao", titulo: "Participação Especial", podem: ["amigos", "coracao"], dica: "O amigo ou a amiga da família que marcou o ano de 2026.", explica: "Para amigos que não são parentes. Este prêmio olha só para 2026: vale quem fez algo marcante neste ano, como aparecer num momento importante, ajudar numa hora difícil ou animar uma festa. Pode ganhar até quem conheceu a família há pouco. Na dúvida, pergunte: se essa pessoa tivesse sumido em 2026, ainda mereceria? Se não, é aqui. Se sim, é Sobrenome Honorário.", indicados: ["Ericke", "Glória", "Joaquim", "Waldir"] },
        { id: "sobrenome", titulo: "Sobrenome Honorário", podem: ["amigos", "coracao"], dica: "O amigo ou a amiga de longa data que já é da família.", explica: "Para amigos que não são parentes. Este prêmio olha a história toda, não só 2026: é de quem está há tantos anos por perto que ninguém mais lembra que não é parente, tem lugar garantido na mesa e é chamado para tudo. O que aconteceu neste ano não conta. Na dúvida, pergunte: se essa pessoa tivesse sumido em 2026, ainda mereceria? Se sim, é aqui. Se não, é Participação Especial.", indicados: ["Cristiane", "Ericke", "Glória", "Waldir"] },
      ] },
    { id: "tios", titulo: "Tios, Tias e Avós", emoji: "💃", podem: ["tios", "avos"],
      desc: "Concorrem os tios e as tias, e também o vô e a vó. Só na Mão na Massa os dois ficam fora de concurso.",
      cats: [
        { id: "valsa", titulo: "Pé de Valsa", dica: "Quem não sai da pista de dança.", explica: "É quem puxa todo mundo para dançar, conhece todos os passos (ou inventa os seus) e só sai da pista quando a música acaba. Vale dançar bem ou só animar muito: o prêmio é para quem mais anima a pista nas festas da família.", indicados: ["Alessandra", "Ana Paula", "Fernanda", "Wellington"] },
        { id: "causo", titulo: "Contador de Causo", dica: "Quem conta as melhores histórias.", explica: "Os causos de antigamente, as lembranças da família, as aventuras de viagem, aquela história que todo mundo já ouviu e mesmo assim pede para contar de novo. Vale história verdadeira ou um pouco aumentada: o que importa é prender a roda inteira até o final.", indicados: ["Divino", "Ronivaldo", "Vô", "Wellington"] },
        { id: "massa", titulo: "Mão na Massa", prato: true, podem: ["tios"], dica: "Quem faz a melhor comida da família, depois da vó (ela fica fora de concurso).", explica: "Pense em quem cozinha o prato que todo mundo espera nos almoços e nas festas: o doce que acaba primeiro, o tempero que ninguém consegue copiar, a receita que todo mundo pede. Toque no nome e escreva o prato que faz essa pessoa merecer o prêmio.", ph: "Ex.: Tia Fulana, pelo pudim", indicados: ["Fernanda", "Marilene", "Tia Maria", "Weslene"] },
        { id: "brasa", titulo: "Mestre da Brasa", prato: "opcional", podem: ["tios", "avos", "amigos"], dica: "Quem faz o melhor churrasco da família.", explica: "É quem acerta o ponto da carne, cuida da churrasqueira o dia inteiro sem reclamar e não deixa faltar nada no prato de ninguém. Se quiser, escreva também a especialidade da pessoa no espaço que aparece depois de tocar no nome: picanha, costela, linguiça, pão de alho...", ph: "Nome (e a especialidade, se quiser)", indicados: ["Ericke", "Ronivaldo", "Wellington", "Wesley"] },
      ] },
    { id: "geral", titulo: "Geral", emoji: "🏆", podem: ["primos", "tios", "avos", "agregados", "amigos", "coracao"],
      desc: "Aqui todo mundo concorre junto: primos, tios, agregados e amigos. O vô e a vó entram no Garfo de Ouro e na Dupla Inseparável.",
      cats: [
        { id: "garfo", titulo: "Garfo de Ouro", dica: "Quem nunca recusa uma repetida.", explica: "O primeiro da fila do almoço, o último a sair da mesa, quem sempre acha espaço para mais um pedaço de sobremesa. É uma homenagem carinhosa a quem mais aproveita (e elogia) a comida da família.", indicados: ["Gabriel", "Luiz Felipe", "Maria Eduarda", "Wellington"] },
        { id: "casal", titulo: "Casal do Ano", podem: ["primos", "tios", "agregados", "amigos", "coracao"], dica: "O casal que mais brilhou neste ano.", explica: "Pode ser por um acontecimento de 2026, como casamento, noivado, bodas, bebê a caminho, casa nova ou a viagem dos sonhos, ou simplesmente por ser o casal mais parceiro e animado do ano. Vale casal de qualquer idade, casado ou namorando.", ph: "Os dois nomes", par: true, indicados: ["Ângela e Uesclei", "Cristiane e Ericke", "Maria Eduarda e Victor (da Maria Eduarda)", "Tia Maria e Tio Dimas"] },
        { id: "dupla", titulo: "Dupla Inseparável", dica: "Duas pessoas que estão sempre juntas, sem ser casal.", explica: "Irmãos, primos, mãe e filha, tia e sobrinho, vó e neta, cunhadas, amigos: onde um está, o outro está do lado. São os que chegam juntos, saem juntos e aprontam juntos nas festas.", ph: "Os dois nomes", par: true, indicados: ["Uesclei e Victor (primo)", "Waldir e Ronivaldo", "Weslene e Eduardo", "Wesley e Ana Júlia"] },
        { id: "sumido", titulo: "Sumido do Ano", podem: ["primos", "tios", "agregados", "amigos", "coracao"], dica: "Quem menos apareceu neste ano. É de brincadeira!", explica: "Quem sumiu do grupo, faltou aos almoços e só deu sinal de vida no aniversário. Ninguém fica chateado: o prêmio é um convite carinhoso para aparecer mais em 2027.", indicados: ["Eduardo", "João Paulo", "Louizy", "Maria Clara"] },
      ] },
  ],
};
