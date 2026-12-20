import type { EraId } from '../data/marcos';
import type { FiltroPersonagem, TipoObra } from '../data/fas';
import type { PersonagemId } from '../data/personagens';
import type { RegiaoId } from '../data/regioes';

type Ficha = {
  /** título da campeã no jogo */
  titulo: string;
  regiao: string;
  gancho: string;
  historia: string;
  /** falas originais, escritas para o site: nunca trechos da letra */
  falas: [string, string];
  noKda: string;
  retratoAlt: string;
};

/** título grande: a parte em cromo e a parte em itálico rosa */
type Titulo = { rotulo: string; titulo: string; tituloEm: string };

export interface Dicionario {
  htmlLang: string;
  idiomaRotulo: string;
  verNoClipe: string;
  carregando: string;
  hero: Titulo & { subtitulo: string; dica: string };
  retorno: {
    rotulo: string;
    titulo: string;
    texto: string;
    palavrasChave: string[];
    numeros: { valor: string; legenda: string }[];
  };
  mapa: Titulo & {
    texto: string;
    regioes: Record<RegiaoId, { nome: string; quem: string; texto: string }>;
    /** nomes curtos dos marcadores no mapa */
    marcas: Record<Exclude<RegiaoId, 'sombra'>, string>;
  };
  caixao: { titulo: string; descricao: string };
  troca: { titulo: string; descricao: string; tocar: string };
  quatro: { rotulo: string; titulo: string; personagens: Record<PersonagemId, Ficha> };
  vozes: Titulo & {
    texto: string;
    como: string;
    desde: string;
    estreia: string;
    perfil: string;
    /** pela personagem que cada uma canta */
    linhas: Record<PersonagemId, [string, string]>;
    nota: string;
  };
  tempo: Titulo & {
    eras: Record<EraId, string>;
    anterior: string;
    proximo: string;
    navRotulo: string;
    /** na mesma ordem de src/data/marcos.ts */
    marcos: { data: string; titulo: string; texto: string }[];
  };
  ep: Titulo & {
    texto: string;
    capaAlt: string;
    faixas: { nome: string; quem: string; nota: string }[];
    botao: string;
    nota: string;
  };
  fas: Titulo & {
    texto: string;
    filtrarPersonagem: string;
    filtrarTipo: string;
    personagens: Record<FiltroPersonagem | 'confirmar', string>;
    tipos: Record<TipoObra | 'todos', string>;
    ver: string;
    abrirPostagem: string;
    janela: string;
    fechar: string;
    anterior: string;
    proxima: string;
    nota: string;
    abrirNo: string;
    convite: { titulo: string; texto: string; botao: string };
    vazio: string;
  };
  coracao: { rotulo: string; frase: string };
  assista: { rotulo: string; titulo: string; apoio: string; botao: string };
  rodape: {
    projeto: string;
    clipeOficial: string;
    creditos: string;
    remocao: string;
    contato: string;
    imagemAlt: string;
  };
}

export const pt: Dicionario = {
  htmlLang: 'pt-BR',
  idiomaRotulo: 'Idioma',
  verNoClipe: 'Ver no clipe',
  carregando: 'Despertando',
  hero: {
    rotulo: 'Projeto de fã · O retorno de 2026',
    titulo: 'Do velório',
    tituloEm: 'ao incêndio',
    subtitulo: 'Seis anos depois, Ahri, Evelynn, Akali e Kai’Sa voltam com FIRESTARTER.',
    dica: 'Role para despertá-las',
  },
  retorno: {
    rotulo: 'O retorno',
    titulo: 'Seis anos de silêncio',
    texto:
      'A última música inédita tinha saído em 2020. Em outubro de 2026, o grupo voltou com um clipe da Fortiche, o estúdio de Arcane, e uma fase nova: mais madura, com cara de alta-costura e cheiro de fumaça. O silêncio virou fogo, a pausa virou estreia, e o velório virou passarela.',
    palavrasChave: ['fogo', 'estreia', 'passarela'],
    numeros: [
      { valor: '6 anos', legenda: 'desde o último inédito' },
      { valor: '9,2 mi', legenda: 'views nas primeiras 24 horas' },
      { valor: '4 faixas', legenda: 'no EP FIRESTARTER' },
      { valor: '19 out 2026', legenda: 'estreia do clipe' },
    ],
  },
  mapa: {
    rotulo: 'O mundo delas',
    titulo: 'Antes do palco,',
    tituloEm: 'Runeterra',
    texto:
      'Fora do K/DA, as quatro têm outra vida: são campeãs de League of Legends, cada uma vinda de um canto diferente de Runeterra.',
    regioes: {
      jonia: {
        nome: 'Jônia',
        quem: 'Ahri e Akali',
        texto:
          'Arquipélago onde a magia espiritual corre solta. Uma é vastaya, metade raposa. A outra foi treinada para guardar o equilíbrio e escolheu quebrá-lo.',
      },
      shurima: {
        nome: 'Shurima e o Vazio',
        quem: 'Kai’Sa',
        texto:
          'Nasceu no deserto de Shurima. Aos dez anos, o chão se abriu e o Vazio a levou. Voltou anos depois, vestida por ele.',
      },
      sombra: {
        nome: 'Em toda parte',
        quem: 'Evelynn',
        texto:
          'Não tem terra natal. Nasceu da dor de uma guerra e vive nas frestas do mundo, onde ninguém olha.',
      },
    },
    marcas: { jonia: 'Jônia', shurima: 'Shurima' },
  },
  caixao: {
    titulo: 'Do caixão para o palco',
    descricao:
      'Um caixão de madeira com espinhos de ferro atravessa a tela, se abre, e Kai’Sa sai andando pelo palco.',
  },
  troca: {
    titulo: 'A chama muda de mãos',
    descricao: 'Em meio a uma fita de fogo, Evelynn dá lugar a Ahri.',
    tocar: 'Tocar o trecho',
  },
  quatro: {
    rotulo: 'O elenco',
    titulo: 'As quatro',
    personagens: {
      ahri: {
        titulo: 'A Raposa de Nove Caudas',
        regiao: 'Jônia',
        gancho: 'Vive das memórias dos outros e passou a vida procurando a própria.',
        historia:
          'Vastaya criada entre raposas do gelo, sem saber de onde veio. Aprendeu a sentir o que rouba e decidiu carregar a culpa em vez de esquecê-la. No K/DA, é a líder: a primeira a abrir os olhos.',
        falas: [
          'Me enterraram com flores. Eu trouxe o fósforo.',
          'Guardo memórias que não são minhas. Esta eu fiz questão de viver.',
        ],
        noKda: 'A líder · voz de MIYEON',
        retratoAlt: 'Ahri em close frontal, com visor felino rosa e marcas de bigode no rosto',
      },
      evelynn: {
        titulo: 'O Abraço da Agonia',
        regiao: 'Sem terra natal',
        gancho: 'Nasceu da dor de uma guerra e nunca perdeu o gosto por ela.',
        historia:
          'É uma demônia que veste um rosto humano como quem veste um vestido. Atrai as vítimas com promessas e as deixa sem nada, uma por vez. No K/DA, é a diva: quem dita a pose e a temperatura do palco.',
        falas: [
          'Velório ou estreia? Para mim sempre foi a mesma noite.',
          'Quem me olha por tempo demais esquece de piscar.',
        ],
        noKda: 'A diva · voz de Sophie Powers',
        retratoAlt:
          'Evelynn em close, com olhos dourados, batom vermelho e gargantilha de metal, iluminada pelo fogo',
      },
      akali: {
        titulo: 'A Assassina Renegada',
        regiao: 'Jônia',
        gancho: 'Foi criada para guardar o equilíbrio. Preferiu agir.',
        historia:
          'Herdou da mãe o posto de Punho das Sombras na Ordem Kinkou. Cansada de esperar enquanto Jônia sofria, deixou a ordem e passou a lutar sozinha. No K/DA, é a rapper: quem quebra o ritmo de propósito.',
        falas: [
          'Regra de velório? Nunca li. Não pretendo ler.',
          'Saí de uma ordem inteira. Um caixão não me segura.',
        ],
        noKda: 'A rapper · voz de SOYEON',
        retratoAlt: 'Akali com chapéu de pelo e visor espelhado rosa, mechas rosa ao vento',
      },
      kaisa: {
        titulo: 'A Filha do Vazio',
        regiao: 'Shurima e o Vazio',
        gancho: 'Sobreviveu sozinha no escuro. Um caixão é só mais uma saída.',
        historia:
          'Engolida pelo Vazio aos dez anos, voltou à superfície com uma armadura viva colada à pele. Protege quem a chama de monstro. No K/DA, é a dançarina principal: quem segura o ritmo quando tudo ameaça desmoronar.',
        falas: [
          'Passei tempo demais no escuro para ter medo de um caixão.',
          'Meu brilho não precisa de fósforo.',
        ],
        noKda: 'A dançarina principal · voz de Mimi Webb',
        retratoAlt: 'Kai’Sa em close, com visor rosa e choker de anéis prateados',
      },
    },
  },
  vozes: {
    rotulo: 'Quem canta',
    titulo: 'As vozes',
    tituloEm: 'por trás delas',
    texto: 'Duas vozes estão no grupo desde a estreia, em 2018. Duas chegaram agora.',
    como: 'como',
    desde: 'Desde 2018',
    estreia: 'Estreia em 2026',
    perfil: 'Perfil oficial',
    linhas: {
      ahri: [
        'Vocalista do grupo coreano i\u2060-\u2060dle, nascida em Incheon.',
        'É a voz de Ahri desde POP/STARS e estreou solo em 2022 com o EP My.',
      ],
      akali: [
        'Líder, rapper e principal produtora do i\u2060-\u2060dle, nascida em Seul.',
        'Ficou conhecida em programas de rap em 2016. Também é Akali no True Damage, outro grupo virtual da Riot.',
      ],
      evelynn: [
        'Cantora e compositora canadense de hyperpop.',
        'Já compunha para o K-pop, com créditos para IVE, NMIXX e ILLIT, e cria o próprio visual.',
      ],
      kaisa: [
        'Cantora e compositora inglesa, de Canterbury.',
        'Entrou no top 10 britânico com “Good Without” (2021) e abriu a turnê norte-americana de Tate McRae em 2022.',
      ],
    },
    nota: 'Em 2018, Evelynn e Kai’Sa foram cantadas por Madison Beer e Jaira Burns.',
  },
  tempo: {
    rotulo: 'A trajetória',
    titulo: 'De 2018',
    tituloEm: 'a 2026',
    eras: {
      pop: 'Era POP/STARS',
      more: 'Era ALL OUT · MORE',
      fogo: 'Era FIRESTARTER',
    },
    anterior: 'Marco anterior',
    proximo: 'Próximo marco',
    navRotulo: 'Marcos',
    marcos: [
      {
        data: 'Nov 2018',
        titulo: 'POP/STARS',
        texto:
          'Estreia ao vivo, em realidade aumentada, na abertura do Mundial em Incheon. O clipe faz 5 milhões de views no primeiro dia.',
      },
      {
        data: 'Ago 2020',
        titulo: 'THE BADDEST',
        texto: 'O primeiro sinal de vida depois de dois anos.',
      },
      {
        data: 'Nov 2020',
        titulo: 'ALL OUT',
        texto: 'Primeiro EP, com cinco faixas, “MORE” como single e Seraphine como convidada.',
      },
      {
        data: '2021',
        titulo: 'Os prêmios',
        texto: '“MORE” ganha Melhor Canção Original no G.A.N.G. Awards, e o grupo leva um Webby.',
      },
      {
        data: '2022',
        titulo: 'Platina',
        texto: 'POP/STARS recebe disco de platina nos Estados Unidos.',
      },
      {
        data: 'Out 2026',
        titulo: 'FIRESTARTER',
        texto:
          'Depois de seis anos de pausa, o retorno: clipe da Fortiche, vozes novas e um EP de quatro faixas.',
      },
      {
        data: 'Nov 2026',
        titulo: 'De volta ao palco',
        texto: 'As quatro voltam à abertura do Mundial, oito anos depois da estreia.',
      },
    ],
  },
  ep: {
    rotulo: 'O disco',
    titulo: 'FIRESTARTER,',
    tituloEm: 'o EP',
    texto: 'Quatro faixas, lançadas em 21 de outubro de 2026.',
    capaAlt: 'Trecho do clipe: as quatro no palco sob a chuva de confete',
    faixas: [
      {
        nome: 'FIRESTARTER',
        quem: 'MIYEON, SOYEON, Sophie Powers e Mimi Webb',
        nota: 'A faixa-título, com as quatro vozes e clipe da Fortiche.',
      },
      {
        nome: 'WATCH ME',
        quem: 'Sophie Powers e Mimi Webb',
        nota: 'Evelynn e Kai’Sa sozinhas. Ganhou um lyric video em 23 de outubro.',
      },
      {
        nome: 'NEVER GOING BACK',
        quem: 'MIYEON e SOYEON',
        nota: 'Ahri e Akali, as duas vozes de 2018, juntas de novo.',
      },
      {
        nome: 'GIRLS',
        quem: 'com DJ Sona',
        nota: 'Sophie Powers, Sorana e Royal & the Serpent, com DJ Sona. Clipe em 5 de novembro.',
      },
    ],
    botao: 'Ouvir o EP',
    nota: 'Links para os perfis oficiais do K/DA nas plataformas de música.',
  },
  fas: {
    rotulo: 'Feito por fãs',
    titulo: 'O fogo',
    tituloEm: 'se espalhou',
    texto:
      'Desenhos, pinturas e cosplays de quem não esperou o próximo clipe para criar. Cada obra aparece direto do perfil de quem fez, com o crédito.',
    filtrarPersonagem: 'Filtrar por personagem',
    filtrarTipo: 'Filtrar por tipo',
    personagens: {
      todas: 'Todas',
      ahri: 'Ahri',
      evelynn: 'Evelynn',
      akali: 'Akali',
      kaisa: 'Kai’Sa',
      grupo: 'O grupo',
      confirmar: 'A confirmar',
    },
    tipos: { todos: 'Tudo', arte: 'Arte', cosplay: 'Cosplay', video: 'Vídeo' },
    ver: 'Ver postagem',
    abrirPostagem: 'Abrir postagem de',
    janela: 'Postagem de fã',
    fechar: 'Fechar',
    anterior: 'Obra anterior',
    proxima: 'Próxima obra',
    nota: 'Postagem pública incorporada do Instagram. Todos os direitos são de quem criou. Se você é o autor e prefere que ela saia daqui, fale com a gente.',
    abrirNo: 'Abrir no Instagram',
    convite: {
      titulo: 'Sua arte aqui',
      texto:
        'Fez arte ou cosplay das quatro? Envie com o seu @ e a autorização para publicar. O crédito é sempre seu.',
      botao: 'Enviar obra',
    },
    vazio: 'A galeria abre em breve. As primeiras obras estão a caminho.',
  },
  coracao: { rotulo: 'Interlúdio', frase: 'Todo fogo começa com uma faísca.' },
  assista: {
    rotulo: 'Assista',
    titulo: 'O clipe inteiro',
    apoio: 'Do primeiro fósforo ao último flash, direto do canal oficial.',
    botao: 'Assistir no YouTube',
  },
  rodape: {
    projeto: 'Projeto de fã, gratuito e não comercial.',
    clipeOficial: 'Clipe oficial',
    creditos:
      'Personagens, música e clipe pertencem à Riot Games. Animação do clipe: Fortiche. Obras de fãs: créditos em cada peça.',
    remocao: 'Fez uma obra que aparece aqui e quer tirá-la do ar?',
    contato: 'Fale com a gente.',
    imagemAlt: 'As quatro em close de grupo, em vermelho monocromático',
  },
};
