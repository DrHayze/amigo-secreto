// Fonte única do Oscar da Família 2026: as mesmas categorias servem para as indicações e, depois, para a votação.
window.OSCAR = {
  edicao: 2026,
  // "indicacoes" agora. Depois: "encerrado" (indicações fechadas) e "votacao" (mesmo link).
  fase: "indicacoes",
  academicos: ["Gabriel", "Fernanda", "William", "Geovana", "Weslene", "Cristiane"],
  lembrete: "Lembrete: de preferência, indique alguém do seu núcleo.",
  // Em cada categoria, "indicados" recebe os finalistas quando a votação abrir.
  blocos: [
    { id: "primos", titulo: "Bloco dos Primos", emoji: "🌟",
      desc: "Concorrem os primos e as primas, os netos do vô e da vó.",
      cats: [
        { id: "orgulho", titulo: "Orgulho do Ano", dica: "O primo ou a prima que mais deu orgulho à família neste ano.", indicados: [] },
        { id: "comediante", titulo: "Comediante do Ano", dica: "O primo ou a prima que mais fez a família rir.", indicados: [] },
        { id: "coringa", titulo: "Primo Coringa", dica: "O primo ou a prima que topa tudo e se encaixa em qualquer turma.", indicados: [] },
      ] },
    { id: "escolha", titulo: "Família por Escolha", emoji: "🤝",
      desc: "Concorrem os agregados e os amigos da família.",
      cats: [
        { id: "agregado", titulo: "Agregado do Ano", dica: "O agregado ou a agregada que mais se enturmou com a família.", indicados: [] },
        { id: "sobrevivente", titulo: "Diploma de Sobrevivente", dica: "O agregado ou a agregada que convive com a família há mais tempo (e sobreviveu!).", indicados: [] },
        { id: "participacao", titulo: "Participação Especial", dica: "O amigo ou a amiga que marcou o ano da família.", indicados: [] },
        { id: "sobrenome", titulo: "Sobrenome Honorário", dica: "O amigo ou a amiga que já é da família.", indicados: [] },
      ] },
    { id: "tios", titulo: "Tios e Tias", emoji: "💃",
      desc: "Concorrem os tios e as tias, e também os outros avós. (O vô e a vó ficam de fora: a noite reserva um momento só deles.)",
      cats: [
        { id: "valsa", titulo: "Pé de Valsa", dica: "Quem não sai da pista de dança.", indicados: [] },
        { id: "causo", titulo: "Contador de Causo", dica: "Quem conta as melhores histórias.", indicados: [] },
        { id: "massa", titulo: "Mão na Massa", dica: "Quem mais ajuda as festas a acontecerem.", indicados: [] },
      ] },
    { id: "geral", titulo: "Geral", emoji: "🏆",
      desc: "Aqui todo mundo concorre junto: primos, tios, agregados e amigos.",
      cats: [
        { id: "garfo", titulo: "Garfo de Ouro", dica: "Quem nunca recusa uma repetida.", indicados: [] },
        { id: "casal", titulo: "Casal do Ano", dica: "O casal que mais brilhou neste ano. Escreva os dois nomes.", ph: "Os dois nomes", indicados: [] },
        { id: "dupla", titulo: "Dupla Inseparável", dica: "Duas pessoas que estão sempre juntas, sem ser casal. Escreva os dois nomes.", ph: "Os dois nomes", indicados: [] },
        { id: "superacao", titulo: "Superação do Ano", dica: "Quem venceu um desafio grande neste ano.", indicados: [] },
        { id: "sumido", titulo: "Sumido do Ano", dica: "Quem menos apareceu neste ano. É de brincadeira! 😄", indicados: [] },
      ] },
  ],
};
