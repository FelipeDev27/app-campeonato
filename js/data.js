// Vitórias, empates, derrotas e gols conforme a classificação oficial por grupo.
export const groupStandings = {
  A: [
    { name: "Engenho Velho F.C", wins: 3, draws: 2, losses: 1, goalsFor: 17, goalsAgainst: 7 },
    { name: "Skemetrepy's F.C", wins: 2, draws: 2, losses: 2, goalsFor: 12, goalsAgainst: 7 },
    { name: "Esperafico UTB Campinense", wins: 2, draws: 2, losses: 2, goalsFor: 14, goalsAgainst: 12 },
    { name: "Juventus F.C", wins: 1, draws: 1, losses: 4, goalsFor: 6, goalsAgainst: 14 },
    { name: "Campinense F.C", wins: 1, draws: 0, losses: 5, goalsFor: 13, goalsAgainst: 27 }
  ],
  B: [
    { name: "Tchuruu Futebol Clube", wins: 5, draws: 0, losses: 0, goalsFor: 12, goalsAgainst: 4 },
    { name: "Fox Futebol Clube", wins: 3, draws: 2, losses: 0, goalsFor: 14, goalsAgainst: 4 },
    { name: "Araçatuba F.C", wins: 2, draws: 3, losses: 0, goalsFor: 16, goalsAgainst: 8 },
    { name: "Motta F.C", wins: 2, draws: 2, losses: 1, goalsFor: 11, goalsAgainst: 11 },
    { name: "Braguense Master", wins: 1, draws: 0, losses: 4, goalsFor: 7, goalsAgainst: 12 },
    { name: "América Campinense", wins: 1, draws: 0, losses: 4, goalsFor: 7, goalsAgainst: 23 }
  ]
};

const teamProfiles = [
  { name: "América Campinense", short: "AC", color: "#e7f2dc", crest: "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw (3).jpeg?v=2" },
  { name: "Araçatuba F.C", short: "AF", color: "#e4ebff", crest: "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw (2).jpeg?v=2" },
  { name: "Braguense Master", short: "BM", color: "#fff1d8", crest: "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw (1).jpeg?v=2" },
  { name: "Campinense F.C", short: "CF", color: "#f6e2e8", crest: "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw.jpeg?v=2" },
  { name: "Engenho Velho F.C", short: "EV", color: "#e2f4f1", crest: "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856 (3).jpeg?v=2" },
  { name: "Esperafico UTB Campinense", short: "EU", color: "#f5eadc", crest: "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856 (2).jpeg?v=2" },
  { name: "Fox Futebol Clube", short: "FF", color: "#e8e8e8", crest: "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856 (1).jpeg?v=2" },
  { name: "Juventus F.C", short: "JF", color: "#e5eddb", crest: "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856.jpeg?v=2" },
  { name: "Motta F.C", short: "MF", color: "#f1e4dc", crest: "./assets/teams/motta-fc.jpeg?v=2" },
  { name: "Skemetrepy's F.C", short: "SF", color: "#ece4f4", crest: "./assets/teams/Gemini_Generated_Image_88zto988zto988zt (1).jpeg?v=2" },
  { name: "Tchuruu Futebol Clube", short: "TF", color: "#e8edf0", crest: "./assets/teams/Gemini_Generated_Image_88zto988zto988zt.jpeg?v=2" }
];

const teamProfileByName = new Map(teamProfiles.map((team) => [team.name, team]));
export const teams = ["A", "B"]
  .flatMap((group) => groupStandings[group].map((standing) => ({
    ...standing,
    group,
    ...teamProfileByName.get(standing.name),
    points: standing.wins * 3 + standing.draws,
    played: standing.wins + standing.draws + standing.losses,
    championships: []
  })))
  .sort((a, b) => (
    b.points - a.points
    || b.wins - a.wins
    || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst)
    || b.goalsFor - a.goalsFor
  ));

// Jogos concluídos desde a 1ª rodada de 2026, conforme os dados recebidos.
export const matches = [
  {
    phase: "1ª Rodada",
    phaseOrder: 0,
    status: "completed",
    date: "2026-08-23",
    time: "08:30",
    venue: "Santa Rosa",
    homeTeam: "Araçatuba F.C",
    awayTeam: "Engenho Velho F.C",
    homeScore: 2,
    awayScore: 2,
    homeScorers: [
      { name: "Elias Tavares Freitas Vigilato", goals: 1 },
      { name: "Wellington Luan Batista Rosa", goals: 1 }
    ],
    awayScorers: [
      { name: "Miguel Bonfim", goals: 1 },
      { name: "Diego José de Oliveira Trubano", goals: 1 }
    ]
  },
  {
    phase: "1ª Rodada",
    phaseOrder: 0,
    status: "completed",
    date: "2026-08-23",
    time: "08:30",
    venue: "Sede",
    homeTeam: "Braguense Master",
    awayTeam: "Campinense F.C",
    homeScore: 2,
    awayScore: 4,
    homeScorers: [{ name: "Rodrigo José da Silva", goals: 2 }],
    awayScorers: [
      { name: "João Henrique Souza Silva", goals: 1 },
      { name: "Oziel Nazareno de Carvalho", goals: 3 }
    ]
  },
  {
    phase: "1ª Rodada",
    phaseOrder: 0,
    status: "completed",
    date: "2026-08-23",
    time: "10:00",
    venue: "Jardim Paulista",
    homeTeam: "Juventus F.C",
    awayTeam: "Tchuruu Futebol Clube",
    homeScore: 1,
    awayScore: 4,
    homeScorers: [{ name: "Danel Palmeira do Nascimento", goals: 1 }],
    awayScorers: [
      { name: "Luiz Fernando Bottega", goals: 1 },
      { name: "Cleudimar Cavalcante da Silva", goals: 1 },
      { name: "Gilmar Pires do Nascimento", goals: 2 }
    ]
  },
  {
    phase: "1ª Rodada",
    phaseOrder: 0,
    status: "completed",
    date: "2026-08-23",
    time: "10:30",
    venue: "Sede",
    homeTeam: "Skemetrepy's F.C",
    awayTeam: "Fox Futebol Clube",
    homeScore: 0,
    awayScore: 2,
    homeScorers: [],
    awayScorers: [
      { name: "Rodrigo Camarori de Freitas", goals: 1 },
      { name: "Dione Wilian Custodio", goals: 1 }
    ]
  },
  {
    phase: "1ª Rodada",
    phaseOrder: 0,
    status: "completed",
    date: "2026-08-23",
    time: "10:30",
    venue: "Santa Rosa",
    homeTeam: "Motta F.C",
    awayTeam: "Esperafico UTB Campinense",
    homeScore: 3,
    awayScore: 3,
    homeScorers: [
      { name: "Everton Lamour", goals: 1 },
      { name: "Carlos Alberto Cordeiro", goals: 2 }
    ],
    awayScorers: [
      { name: "José Antônio da Silva", goals: 1 },
      { name: "Rodrigo Souza Silva", goals: 1 },
      { name: "Elton Daniel Boechat da Costa", goals: 1 }
    ]
  },
  {
    phase: "2ª Rodada",
    phaseOrder: 1,
    status: "completed",
    date: "2026-08-30",
    time: "08:30",
    venue: "Sede",
    homeTeam: "Skemetrepy's F.C",
    awayTeam: "Motta F.C",
    homeScore: 1,
    awayScore: 1,
    homeScorers: [{ name: "Alisson Augusto Garcia de Oliveira", goals: 1 }],
    awayScorers: [{ name: "Moacir Alves de Oliveira", goals: 1 }]
  },
  {
    phase: "2ª Rodada",
    phaseOrder: 1,
    status: "completed",
    date: "2026-08-30",
    time: "08:30",
    venue: "Jardim Paulista",
    homeTeam: "Juventus F.C",
    awayTeam: "Araçatuba F.C",
    homeScore: 3,
    awayScore: 3,
    homeScorers: [{ name: "Leandro Ferreira de Lima", goals: 3 }],
    awayScorers: [
      { name: "Dionata Pires", goals: 1 },
      { name: "Rodrigo Eduardo dos Santos", goals: 1 },
      { name: "Elias Tavares Freitas Vigilato", goals: 1 }
    ]
  },
  {
    phase: "2ª Rodada",
    phaseOrder: 1,
    status: "completed",
    date: "2026-08-30",
    time: "10:00",
    venue: "Santa Rosa",
    homeTeam: "Campinense F.C",
    awayTeam: "Tchuruu Futebol Clube",
    homeScore: 2,
    awayScore: 4,
    homeScorers: [
      { name: "Oziel Nazareno de Carvalho", goals: 1 },
      { name: "João Henrique Souza Silva", goals: 1 }
    ],
    awayScorers: [
      { name: "Fernando Antonio Rocha", goals: 2 },
      { name: "Cleudimar Cavalcante da Silva", goals: 1 },
      { name: "Rogério Diego do Carmo Ferreira", goals: 1 }
    ]
  },
  {
    phase: "2ª Rodada",
    phaseOrder: 1,
    status: "completed",
    date: "2026-08-30",
    time: "10:30",
    venue: "Jardim Paulista",
    homeTeam: "América Campinense",
    awayTeam: "Engenho Velho F.C",
    homeScore: 0,
    awayScore: 6,
    homeScorers: [],
    awayScorers: [
      { name: "Fabio Jose Mocelin", goals: 2 },
      { name: "Edison Santos Santana", goals: 3 },
      { name: "Paulo Roberto Soares Freis", goals: 1 }
    ]
  },
  {
    phase: "2ª Rodada",
    phaseOrder: 1,
    status: "completed",
    date: "2026-08-30",
    time: "10:30",
    venue: "Sede",
    homeTeam: "Fox Futebol Clube",
    awayTeam: "Esperafico UTB Campinense",
    homeScore: 1,
    awayScore: 1,
    homeScorers: [{ name: "Adriano David Herdt", goals: 1 }],
    awayScorers: [{ name: "Rodrigo Souza Silva", goals: 1 }]
  },
  {
    phase: "3ª Rodada",
    phaseOrder: 2,
    status: "completed",
    date: "2026-09-20",
    time: "08:30",
    venue: "Jardim Paulista",
    homeTeam: "Braguense Master",
    awayTeam: "Skemetrepy's F.C",
    homeScore: 1,
    awayScore: 2,
    homeScorers: [{ name: "Daniel de Souza Damião", goals: 1 }],
    awayScorers: [
      { name: "Paulo Robson Tonete", goals: 1 },
      { name: "Lincom Fernando", goals: 1 }
    ]
  },
  {
    phase: "3ª Rodada",
    phaseOrder: 2,
    status: "completed",
    date: "2026-09-20",
    time: "08:30",
    venue: "Santa Rosa",
    homeTeam: "Motta F.C",
    awayTeam: "Engenho Velho F.C",
    homeScore: 2,
    awayScore: 6,
    homeScorers: [
      { name: "Adriano Bueno da Silva", goals: 1 },
      { name: "Everton Lamour", goals: 1 }
    ],
    awayScorers: [
      { name: "Leandro Ramos do Nascimento", goals: 1 },
      { name: "Diego José de Oliveira Trubano", goals: 1 },
      { name: "Fabio Jose Mocelin", goals: 1 },
      { name: "Edison Santos Santana", goals: 3 }
    ]
  },
  {
    phase: "3ª Rodada",
    phaseOrder: 2,
    status: "completed",
    date: "2026-09-20",
    time: "10:00",
    venue: "Sede",
    homeTeam: "Campinense F.C",
    awayTeam: "América Campinense",
    homeScore: 2,
    awayScore: 3,
    homeScorers: [
      { name: "Oziel Nazareno de Carvalho", goals: 1 },
      { name: "João Henrique Souza Silva", goals: 1 }
    ],
    awayScorers: [
      { name: "Luiz Carlos Honaiser", goals: 1 },
      { name: "Fabio Junior Ribeiro", goals: 2 }
    ]
  },
  {
    phase: "3ª Rodada",
    phaseOrder: 2,
    status: "completed",
    date: "2026-09-20",
    time: "10:30",
    venue: "Santa Rosa",
    homeTeam: "Fox Futebol Clube",
    awayTeam: "Juventus F.C",
    homeScore: 3,
    awayScore: 0,
    homeScorers: [
      { name: "Rodrigo Camarori de Freitas", goals: 1 },
      { name: "Jocimar Pereira Herdt", goals: 1 },
      { name: "Adrian Guilherme Dalla Costa", goals: 1 }
    ],
    awayScorers: []
  },
  {
    phase: "3ª Rodada",
    phaseOrder: 2,
    status: "completed",
    date: "2026-09-20",
    time: "10:30",
    venue: "Jardim Paulista",
    homeTeam: "Tchuruu Futebol Clube",
    awayTeam: "Esperafico UTB Campinense",
    homeScore: 1,
    awayScore: 0,
    homeScorers: [{ name: "Cleudimar Cavalcante da Silva", goals: 1 }],
    awayScorers: []
  },
  {
    phase: "4ª Rodada",
    phaseOrder: 3,
    status: "completed",
    date: "2026-09-27",
    time: "08:30",
    venue: "Jardim Paulista",
    homeTeam: "Fox Futebol Clube",
    awayTeam: "Campinense F.C",
    homeScore: 7,
    awayScore: 2,
    homeScorers: [
      { name: "Adrian Guilherme Dalla Costa", goals: 1 },
      { name: "Luiz Tiago Linhares Calixto", goals: 1 },
      { name: "Adriano David Herdt", goals: 2 },
      { name: "Rodrigo Camarori de Freitas", goals: 1 },
      { name: "Leandro David Herdt", goals: 1 },
      { name: "Fabricio Rosa Moraes", goals: 1 }
    ],
    awayScorers: [{ name: "João Henrique Souza Silva", goals: 2 }]
  },
  {
    phase: "4ª Rodada",
    phaseOrder: 3,
    status: "completed",
    date: "2026-09-27",
    time: "08:30",
    venue: "Sede",
    homeTeam: "Juventus F.C",
    awayTeam: "Motta F.C",
    homeScore: 0,
    awayScore: 2,
    homeScorers: [],
    awayScorers: [
      { name: "Everton Lamour", goals: 1 },
      { name: "Allan Alberto da Silva Cordeiro", goals: 1 }
    ]
  },
  {
    phase: "4ª Rodada",
    phaseOrder: 3,
    status: "completed",
    date: "2026-09-27",
    time: "08:30",
    venue: "Santa Rosa",
    homeTeam: "Esperafico UTB Campinense",
    awayTeam: "América Campinense",
    homeScore: 5,
    awayScore: 2,
    homeScorers: [
      { name: "Diego Vinicius Cardoso", goals: 2 },
      { name: "Elton Daniel Boechat da Costa", goals: 1 },
      { name: "Rozelio Martins de Moraes", goals: 1 },
      { name: "Luiz Henrique Almeida de Lima", goals: 1 }
    ],
    awayScorers: [
      { name: "Jefferson Dias Pinto", goals: 1 },
      { name: "Jhonathan Nizer", goals: 1 }
    ]
  },
  {
    phase: "4ª Rodada",
    phaseOrder: 3,
    status: "completed",
    date: "2026-09-27",
    time: "10:30",
    venue: "Jardim Paulista",
    homeTeam: "Araçatuba F.C",
    awayTeam: "Skemetrepy's F.C",
    homeScore: 0,
    awayScore: 0,
    homeScorers: [],
    awayScorers: []
  },
  {
    phase: "4ª Rodada",
    phaseOrder: 3,
    status: "completed",
    date: "2026-09-27",
    time: "10:30",
    venue: "Sede",
    homeTeam: "Engenho Velho F.C",
    awayTeam: "Braguense Master",
    homeScore: 2,
    awayScore: 1,
    homeScorers: [
      { name: "Adriano Ramos dos Santos", goals: 1 },
      { name: "Geilson Pedro da Silva", goals: 1 }
    ],
    awayScorers: [{ name: "Alex Antonio Guadagnin", goals: 1 }]
  },
  {
    phase: "5ª Rodada",
    phaseOrder: 4,
    status: "completed",
    date: "2026-10-18",
    time: "08:30",
    venue: "Sede",
    homeTeam: "América Campinense",
    awayTeam: "Juventus F.C",
    homeScore: 1,
    awayScore: 2,
    homeScorers: [{ name: "Clodoaldo Bogoni", goals: 1 }],
    awayScorers: [
      { name: "Dirlei Cassio Borge", goals: 1 },
      { name: "Osnaldo de Souza", goals: 1 }
    ]
  },
  {
    phase: "5ª Rodada",
    phaseOrder: 4,
    status: "completed",
    date: "2026-10-18",
    time: "10:30",
    venue: "Santa Rosa",
    homeTeam: "Araçatuba F.C",
    awayTeam: "Campinense F.C",
    homeScore: 8,
    awayScore: 2,
    homeScorers: [
      { name: "Elias Tavares Freitas Vigilato", goals: 3 },
      { name: "Dionata Pires", goals: 2 },
      { name: "Rodrigo Eduardo dos Santos", goals: 2 },
      { name: "Carlos de Oliveira", goals: 1 }
    ],
    awayScorers: [
      { name: "João Henrique Souza Silva", goals: 1 },
      { name: "Anderson da Silva Bandeira Santos", goals: 1 }
    ]
  },
  {
    phase: "5ª Rodada",
    phaseOrder: 4,
    status: "completed",
    date: "2026-10-18",
    time: "10:30",
    venue: "Jardim Paulista",
    homeTeam: "Esperafico UTB Campinense",
    awayTeam: "Braguense Master",
    homeScore: 4,
    awayScore: 2,
    homeScorers: [
      { name: "Luiz Henrique Almeida de Lima", goals: 3 },
      { name: "Diego Vinicius Cardoso", goals: 1 }
    ],
    // A fonte oficial identifica um gol; o autor do segundo não foi informado.
    awayScorers: [
      { name: "Alex Antonio Guadagnin", goals: 1 },
      { name: "Autor não informado", goals: 1 }
    ]
  },
  {
    phase: "5ª Rodada",
    phaseOrder: 4,
    status: "completed",
    date: "2026-10-18",
    time: "10:30",
    venue: "Sede",
    homeTeam: "Engenho Velho F.C",
    awayTeam: "Fox Futebol Clube",
    homeScore: 1,
    awayScore: 1,
    homeScorers: [{ name: "Geilson Pedro da Silva", goals: 1 }],
    awayScorers: [{ name: "Luiz Tiago Linhares Calixto", goals: 1 }]
  },
  {
    phase: "5ª Rodada",
    phaseOrder: 4,
    status: "completed",
    date: "2026-11-05",
    time: "19:00",
    venue: "Osnizão",
    homeTeam: "Tchuruu Futebol Clube",
    awayTeam: "Skemetrepy's F.C",
    homeScore: 2,
    awayScore: 1,
    homeScorers: [
      { name: "Gilson Gonçalves da Silva", goals: 1 },
      { name: "Wilher Lopes do Nascimento", goals: 1 }
    ],
    awayScorers: [{ name: "Alisson Augusto Garcia de Oliveira", goals: 1 }]
  },
  {
    phase: "6ª Rodada",
    phaseOrder: 5,
    status: "completed",
    date: "2026-11-08",
    time: "08:30",
    venue: "Jardim Paulista",
    homeTeam: "Campinense F.C",
    awayTeam: "Motta F.C",
    homeScore: 1,
    awayScore: 3,
    homeScorers: [{ name: "João Henrique Souza Silva", goals: 1 }],
    awayScorers: [
      { name: "Ademir Vicente Dias", goals: 1 },
      { name: "Everton Lamour", goals: 2 }
    ]
  },
  {
    phase: "6ª Rodada",
    phaseOrder: 5,
    status: "completed",
    date: "2026-11-08",
    time: "08:30",
    venue: "Sede",
    homeTeam: "Esperafico UTB Campinense",
    awayTeam: "Araçatuba F.C",
    homeScore: 1,
    awayScore: 3,
    homeScorers: [{ name: "Ado Leonilton Cardoso", goals: 1 }],
    awayScorers: [
      { name: "Luciano de Oliveira Santos", goals: 1 },
      { name: "Dionata Pires", goals: 1 },
      { name: "Gilmar Ferreira Junior", goals: 1 }
    ]
  },
  {
    phase: "6ª Rodada",
    phaseOrder: 5,
    status: "completed",
    date: "2026-11-08",
    time: "08:30",
    venue: "Santa Rosa",
    homeTeam: "Braguense Master",
    awayTeam: "Juventus F.C",
    homeScore: 1,
    awayScore: 0,
    homeScorers: [{ name: "Rodrigo José da Silva", goals: 1 }],
    awayScorers: []
  },
  {
    phase: "6ª Rodada",
    phaseOrder: 5,
    status: "completed",
    date: "2026-11-08",
    time: "10:30",
    venue: "Santa Rosa",
    homeTeam: "Skemetrepy's F.C",
    awayTeam: "América Campinense",
    homeScore: 8,
    awayScore: 1,
    homeScorers: [
      { name: "Cherlon Luis Luza", goals: 1 },
      { name: "Anderson Marsola", goals: 2 },
      { name: "Paulo Cezar Dias da Silva", goals: 1 },
      { name: "João Batista Gonçalves", goals: 1 },
      { name: "Jose Eduardo Laguna", goals: 2 },
      { name: "Marcio Rodrigo Siqueira", goals: 1 }
    ],
    awayScorers: [{ name: "Jefferson Dias Pinto", goals: 1 }]
  },
  {
    phase: "6ª Rodada",
    phaseOrder: 5,
    status: "completed",
    date: "2026-11-08",
    time: "10:30",
    venue: "Sede",
    homeTeam: "Engenho Velho F.C",
    awayTeam: "Tchuruu Futebol Clube",
    homeScore: 0,
    awayScore: 1,
    homeScorers: [],
    awayScorers: [{ name: "Roberto Gonçalves Leonel", goals: 1 }]
  },
  {
    phase: "Quartas de final",
    phaseOrder: 6,
    status: "completed",
    date: "2026-11-15",
    time: "08:30",
    venue: "Jardim Paulista",
    homeTeam: "Skemetrepy's F.C",
    awayTeam: "Esperafico UTB Campinense",
    homeScore: 1,
    awayScore: 2,
    homeScorers: [{ name: "Jose Eduardo Laguna", goals: 1 }],
    awayScorers: [
      { name: "Luiz Henrique Almeida de Lima", goals: 1 },
      { name: "Diego Vinicius Cardoso", goals: 1 }
    ]
  },
  {
    phase: "Quartas de final",
    phaseOrder: 6,
    status: "completed",
    date: "2026-11-15",
    time: "08:30",
    venue: "Sede",
    homeTeam: "Engenho Velho F.C",
    awayTeam: "Juventus F.C",
    homeScore: 0,
    awayScore: 0,
    homeScorers: [],
    awayScorers: []
  },
  {
    phase: "Quartas de final",
    phaseOrder: 6,
    status: "completed",
    date: "2026-11-15",
    time: "10:30",
    venue: "Sede",
    homeTeam: "Tchuruu Futebol Clube",
    awayTeam: "Motta F.C",
    homeScore: 3,
    awayScore: 0,
    homeScorers: [
      { name: "Rogério Diego do Carmo Ferreira", goals: 2 },
      { name: "Cleudimar Cavalcante da Silva", goals: 1 }
    ],
    awayScorers: []
  },
  {
    phase: "Quartas de final",
    phaseOrder: 6,
    status: "completed",
    date: "2026-11-15",
    time: "10:30",
    venue: "Jardim Paulista",
    homeTeam: "Fox Futebol Clube",
    awayTeam: "Araçatuba F.C",
    homeScore: 1,
    awayScore: 2,
    homeScorers: [{ name: "Luiz Tiago Linhares Calixto", goals: 1 }],
    awayScorers: [
      { name: "Elias Tavares Freitas Vigilato", goals: 1 },
      { name: "Valerio Bitencourt de Freitas", goals: 1 }
    ]
  },
  {
    phase: "Semifinal",
    phaseOrder: 7,
    status: "completed",
    date: "2026-11-29",
    time: "08:30",
    venue: "Jardim Paulista",
    homeTeam: "Engenho Velho F.C",
    awayTeam: "Esperafico UTB Campinense",
    homeScore: 2,
    awayScore: 2,
    homeScorers: [
      { name: "Luiz Fernandes Franco de Souza", goals: 1 },
      { name: "Geilson Pedro da Silva", goals: 1 }
    ],
    awayScorers: [{ name: "Luiz Henrique Almeida de Lima", goals: 2 }]
  },
  {
    phase: "Semifinal",
    phaseOrder: 7,
    status: "completed",
    date: "2026-11-29",
    time: "10:30",
    venue: "Jardim Paulista",
    homeTeam: "Tchuruu Futebol Clube",
    awayTeam: "Araçatuba F.C",
    homeScore: 2,
    awayScore: 1,
    homeScorers: [
      { name: "Fernando Antonio Rocha", goals: 1 },
      { name: "Rogério Diego do Carmo Ferreira", goals: 1 }
    ],
    awayScorers: [{ name: "Daniceli Pereira de Camargo", goals: 1 }]
  },
  {
    phase: "Final",
    phaseOrder: 8,
    status: "completed",
    date: "2026-12-06",
    time: "09:30",
    venue: "Sede",
    homeTeam: "Tchuruu Futebol Clube",
    awayTeam: "Engenho Velho F.C",
    homeScore: 3,
    awayScore: 1,
    homeScorers: [
      { name: "Cleudimar Cavalcante da Silva", goals: 1 },
      { name: "Rogério Diego do Carmo Ferreira", goals: 1 },
      { name: "Fernando Antonio Rocha", goals: 1 }
    ],
    awayScorers: [{ name: "Edison Santos Santana", goals: 1 }]
  }
];

// Anúncios são opcionais. O banner fica oculto quando não houver nenhum.
export const ads = [];

// Marque estatísticas fictícias para não incluí-las nos resumos de dados reais.
// Retratos e estatísticas são opcionais; vídeos de destaque ficam em assets/highlights.
export const players = [
  {
    name: "Rogério",
    team: "Tchuruu Futebol Clube",
    number: null,
    position: "Atacante",
    goals: 5,
    assists: 2,
    assistsAreFictional: true,
    color: "#e7f2dc",
    photo: "./assets/players/rogerio.jpeg?v=2",
    journey: "Conhecido por sua raça e qualidade na hora de finalizar.",
    highlight: {
      video: "./assets/highlights/rogerio-finalizacao.mp4",
      title: "Lance de Rogério",
      description: "Conhecido por sua raça e qualidade na hora de finalizar."
    }
  },
  {
    name: "Lucas Oliveira",
    team: "Atlético Central",
    number: 10,
    position: "Meio-campista",
    goals: 5,
    assists: 6,
    color: "#e4ebff",
    photo: "./assets/players/lucas-oliveira.svg",
    journey: "Começou organizando as equipes da escola e hoje dita o ritmo do Atlético Central. É conhecido pelos passes entre linhas e pela visão de jogo."
  },
  {
    name: "André Costa",
    team: "Estrela do Sul",
    number: 7,
    position: "Atacante",
    goals: 6,
    assists: 2,
    color: "#fff1d8",
    photo: "./assets/players/andre-costa.svg",
    journey: "Depois de jogar como lateral nas categorias de base do bairro, virou atacante pela capacidade de arrancar e finalizar com os dois pés.",
    highlight: {
      animation: "curve",
      title: "Chute colocado no ângulo",
      description: "Lance fictício: André recebe na entrada da área, corta para dentro e acerta o ângulo."
    }
  },
  {
    name: "Pedro Henrique",
    team: "Real Esperança",
    number: 1,
    position: "Goleiro",
    goals: 0,
    assists: 0,
    saves: 24,
    color: "#f6e2e8",
    photo: "./assets/players/pedro-henrique.svg",
    journey: "Inspirado pelo goleiro do time da família, começou a treinar ainda criança. Hoje lidera a defesa do Real Esperança e soma 24 defesas."
  },
  {
    name: "Marcos Vinícius",
    team: "Vila Nova FC",
    number: 11,
    position: "Atacante",
    goals: 4,
    assists: 4,
    color: "#e2f4f1",
    photo: "./assets/players/marcos-vinicius.svg",
    journey: "Versátil desde os primeiros campeonatos comunitários, Marcos alterna entre as pontas e ajuda o Vila Nova tanto com gols quanto com assistências."
  },
  {
    name: "João Paulo",
    team: "Grêmio da Serra",
    number: 8,
    position: "Meio-campista",
    goals: 3,
    assists: 5,
    color: "#f5eadc",
    photo: "./assets/players/joao-paulo.svg",
    journey: "Formado em projetos esportivos da comunidade, João Paulo se tornou o ponto de equilíbrio do Grêmio da Serra, combinando marcação e chegada ao ataque."
  }
];

// Patrocinadores demonstrativos; substitua nomes, logos e contatos antes de publicar.
export const sponsors = [
  {
    name: "Bar do Zeca",
    category: "GASTRONOMIA",
    description: "Um ponto de encontro da torcida para conversar sobre futebol e aproveitar a comida da casa.",
    phone: "",
    color: "#f5e5d5",
    logo: "./assets/sponsors/bar-do-zeca.svg"
  },
  {
    name: "Constrular",
    category: "CONSTRUÇÃO",
    description: "Materiais para construir e reformar, com atendimento próximo da comunidade.",
    phone: "",
    color: "#e5ebd7",
    logo: "./assets/sponsors/constrular.svg"
  },
  {
    name: "Esporte & Cia",
    category: "ARTIGOS ESPORTIVOS",
    description: "Uniformes e equipamentos para vestir as cores do time dentro e fora de campo.",
    phone: "",
    color: "#e3e9f8",
    logo: "./assets/sponsors/esporte-e-cia.svg"
  },
  {
    name: "Clínica Vida",
    category: "SAÚDE",
    description: "Cuidado e bem-estar para quem joga, torce e vive o esporte local.",
    phone: "",
    color: "#f5e3e8",
    logo: "./assets/sponsors/clinica-vida.svg"
  }
];

// Valores fictícios para apresentação; não representam acessos reais.
export const metrics = [
  { icon: "◉", change: "EXEMPLO", value: "112", label: "Acessos hoje" },
  { icon: "↗", change: "EXEMPLO", value: "842", label: "Acessos nos últimos 7 dias" },
  { icon: "▥", change: "EXEMPLO", value: "3.460", label: "Acessos neste mês" },
  { icon: "✦", change: "EXEMPLO", value: "186", label: "Cliques em anúncios" }
];

// A soma é 842, igual ao exemplo de acessos dos últimos sete dias acima.
export const weeklyViews = [
  { day: "SEG", views: 86 },
  { day: "TER", views: 104 },
  { day: "QUA", views: 121 },
  { day: "QUI", views: 98 },
  { day: "SEX", views: 147 },
  { day: "SÁB", views: 174 },
  { day: "DOM", views: 112 }
];
