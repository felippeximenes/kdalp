import type { EraId } from '../data/marcos';
import type { PersonagemId } from '../data/personagens';
import type { RegiaoId } from '../data/regioes';
import type { TipoVideo, VideoId } from '../data/videos';

type Ficha = {
  /** papel na banda */
  papel: string;
  gancho: string;
  historia: string;
  /** a fase atual, no FIRESTARTER */
  fogo: string;
  /** quem é a campeã no jogo */
  jogo: string;
  voz: string;
  retratoAlt: string;
};

/** título grande: a parte em cromo e a parte em itálico rosa */
type Titulo = { rotulo: string; titulo: string; tituloEm: string };

export interface Dicionario {
  htmlLang: string;
  idiomaRotulo: string;
  carregando: string;
  /** a navegação lateral; as seções que faltam aqui usam o próprio rótulo */
  navegacao: {
    rotulo: string;
    quatro: string;
    vozes: string;
    tempo: string;
    ep: string;
    fas: string;
  };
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
  rasante: { titulo: string; descricao: string; tocar: string };
  quatro: {
    rotulo: string;
    titulo: string;
    rotulos: { fogo: string; jogo: string };
    personagens: Record<PersonagemId, Ficha>;
  };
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
    apoio: string;
    /** no celular, sem mouse */
    apoioToque: string;
    /** na mesma ordem de src/data/marcos.ts */
    marcos: { data: string; titulo: string; texto: string }[];
  };
  ep: Titulo & {
    texto: string;
    capaAlt: string;
    faixas: { nome: string; quem: string; nota: string }[];
    ouca: string;
    /** seguido do nome da plataforma, para o leitor de tela */
    ouvirNo: string;
    nota: string;
  };
  videos: Titulo & {
    texto: string;
    /** nome da lista de abas, para leitores de tela */
    eras: string;
    quemCanta: string;
    assistir: string;
    abrir: string;
    tipos: Record<TipoVideo, string>;
    itens: Record<VideoId, { quem: string; nota: string }>;
  };
  fas: Titulo & {
    texto: string;
    nota: string;
    /** nome acessível do link no @ */
    abrirPost: (autor: string) => string;
    /** título do iframe, seguido do @ */
    postDe: string;
    verNoInstagram: string;
    /** celular: abre os posts depois dos primeiros */
    verMais: string;
    convite: {
      selo: string;
      titulo: string;
      texto: string;
      botao: string;
      /** e-mail de envio: assunto e roteiro já preenchidos */
      assunto: string;
      corpo: string;
    };
  };
  coracao: { rotulo: string; fraseAntes: string; fraseDepois: string };
  assista: { rotulo: string; titulo: string; apoio: string; botao: string; botaoEm: string };
  rodape: {
    projeto: string;
    clipeOficial: string;
    creditos: string;
    remocao: string;
    contato: string;
    /** assunto do e-mail de pedido de remoção */
    assuntoRemocao: string;
    criadoPor: string;
    email: string;
    imagemAlt: string;
  };
}

export const pt: Dicionario = {
  htmlLang: 'pt-BR',
  idiomaRotulo: 'Idioma',
  carregando: 'Despertando',
  navegacao: {
    rotulo: 'Seções',
    quatro: 'As quatro',
    vozes: 'As vozes',
    tempo: 'A trajetória',
    ep: 'O disco',
    fas: 'Fãs',
  },
  hero: {
    rotulo: 'Projeto de fã · Outubro de 2026',
    titulo: 'Elas',
    tituloEm: 'voltaram.',
    subtitulo:
      'O K/DA voltou em 19 de outubro de 2026, com clipe da Fortiche, um EP de quatro faixas e duas vozes novas: Sophie Powers e Mimi Webb.',
    dica: 'Role para despertá-las',
  },
  retorno: {
    rotulo: 'O retorno',
    titulo: 'Seis anos de silêncio',
    texto:
      'A última música inédita tinha saído em 2020, no EP ALL OUT. Em 19 de outubro de 2026, o K/DA voltou com um clipe da Fortiche, o estúdio de Arcane, que começa num velório e termina num palco sob chuva de confete. Duas vozes de 2018 ficaram, e duas chegaram agora.',
    palavrasChave: ['Fortiche', 'velório', 'confete'],
    numeros: [
      { valor: '6 anos', legenda: 'desde o último inédito' },
      { valor: '3 mi', legenda: 'views nas primeiras seis horas' },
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
      'Um caixão de madeira com espinhos de ferro atravessa a tela, se abre, e Kai’Sa sai andando pelo palco, até um close dos óculos dela.',
  },
  troca: {
    titulo: 'A chama muda de mãos',
    descricao: 'Em meio a uma fita de fogo, Evelynn dá lugar a Ahri.',
    tocar: 'Tocar o trecho',
  },
  rasante: {
    titulo: 'O rasante',
    descricao:
      'Um corte de lâmina rosa parte a ficha da Ahri ao meio; Akali passa de skate soltando faíscas e estende a mão para a câmera.',
    tocar: 'Tocar o trecho',
  },
  quatro: {
    rotulo: 'O elenco',
    titulo: 'As quatro',
    rotulos: { fogo: 'No FIRESTARTER', jogo: 'No jogo' },
    personagens: {
      ahri: {
        papel: 'Fundadora, líder e voz principal',
        gancho: 'Já foi estrela de pop chiclete. Rasgou o contrato para cantar o que queria.',
        historia:
          'Começou cedo, numa carreira solo que fazia sucesso mas não a representava. Cansada das fórmulas da gravadora, saiu, chamou Evelynn e foi atrás de quem faltava: encontrou Kai’Sa dando aula num estúdio de dança, e Akali fechou o grupo. É o centro calmo do K/DA, quem defende que cada uma soe como si mesma.',
        fogo: 'Sabe que voltar igual seria o pior erro. Brinca com o que os fãs esperam e guarda o mistério até o fim.',
        jogo: 'A raposa de nove caudas de Jônia.',
        voz: 'Voz de MIYEON',
        retratoAlt:
          'Ahri de frente no fim da passagem do clipe, com orelhas de raposa, olhos dourados e roupa preta e vermelha contra o fundo escuro',
      },
      evelynn: {
        papel: 'Cofundadora e voz principal',
        gancho: 'Nasceu para o palco e nunca saiu das manchetes.',
        historia:
          'Foi a primeira que Ahri chamou. Imprevisível, vaidosa e impossível de ignorar, define a estética do grupo e empurra as quatro para os riscos mais ousados. Por trás do escândalo, é perfeccionista, e longe das câmeras já ajudou uma fã que tentava encontrar a própria voz.',
        fogo: 'Foi a escolha óbvia para puxar a nova fase. Depois do disco, virou empresária: fecha contratos com os cães de guarda ao lado.',
        jogo: 'Uma demônia que se alimenta da dor alheia.',
        voz: 'Voz de Sophie Powers',
        retratoAlt:
          'Evelynn em close, com olhos dourados, batom vermelho e gargantilha de metal, iluminada pelo fogo',
      },
      akali: {
        papel: 'Rapper, compositora e produtora',
        gancho: 'Nunca aceitou ficar numa faixa só.',
        historia:
          'Veio do estilo de rua, e as rimas pesadas criaram uma legião de fãs. Escreve, produz e é quem mais tensiona o estúdio. Entre uma era e outra, montou o True Damage, seu projeto paralelo de hip-hop.',
        fogo: 'Volta com mais corte do que nunca, ainda forçando a banda a mudar.',
        jogo: 'Uma assassina que abandonou a ordem de Jônia para lutar do próprio jeito.',
        voz: 'Voz de SOYEON',
        retratoAlt: 'Akali com chapéu de pelo e visor espelhado rosa, mechas rosa ao vento',
      },
      kaisa: {
        papel: 'Dançarina principal e coreógrafa',
        gancho: 'Cresceu sem um lugar para chamar de casa. Encontrou um na dança.',
        historia:
          'O trabalho do pai levou a família de cidade em cidade, entre mudanças e internatos. A dança virou abrigo e depois profissão. Dava aulas quando Ahri e Evelynn apareceram no estúdio para chamá-la. Trabalha em silêncio e não aceita um passo fora do lugar.',
        fogo: 'Usou a pausa para viajar e aprender com dançarinos do mundo todo, e isso aparece em cada contagem de oito.',
        jogo: 'A Filha do Vazio, levada por ele no deserto de Shurima.',
        voz: 'Voz de Mimi Webb',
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
      more: 'Era ALL OUT',
      fogo: 'Era FIRESTARTER',
    },
    apoio: 'Três eras, três clipes. Passe o mouse para abrir cada uma.',
    apoioToque: 'Role para ver as três eras.',
    marcos: [
      {
        data: 'Nov 2018',
        titulo: 'POP/STARS',
        texto:
          'Estreia ao vivo, em realidade aumentada, na abertura do Mundial em Incheon. O clipe faz 5 milhões de views no primeiro dia.',
      },
      {
        data: 'Nov 2020',
        titulo: 'ALL OUT',
        texto:
          'Primeiro EP, com cinco faixas e “MORE” como single. No ano seguinte, “MORE” ganha Melhor Canção Original no G.A.N.G. Awards.',
      },
      {
        data: 'Out 2026',
        titulo: 'FIRESTARTER',
        texto:
          'Depois de seis anos de pausa, o retorno: clipe da Fortiche, vozes novas e um EP de quatro faixas. Em novembro, as quatro voltam à abertura do Mundial.',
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
    ouca: 'Ouça o EP',
    ouvirNo: 'Ouvir FIRESTARTER no',
    nota: 'Links oficiais do álbum em cada plataforma.',
  },
  videos: {
    rotulo: 'Além do clipe',
    titulo: 'Cada faixa,',
    tituloEm: 'seu vídeo',
    texto:
      'Lyric videos, visualizers e concept videos que a Riot lançou junto com as músicas. Assista aqui ou no canal oficial.',
    eras: 'Eras',
    quemCanta: 'Quem canta',
    assistir: 'Assistir aqui',
    abrir: 'Abrir no YouTube',
    tipos: {
      lyric: 'lyric video',
      visualizer: 'visualizer',
      concept: 'concept video',
      oficial: 'vídeo oficial',
      clipe: 'clipe oficial',
    },
    itens: {
      'R-JywodifoE': {
        quem: 'Sophie Powers e Mimi Webb',
        nota: 'Evelynn e Kai’Sa sozinhas, as duas vozes novas do grupo. Saiu em 23 de outubro.',
      },
      WZpcuRYP26E: {
        quem: 'MIYEON e SOYEON',
        nota: 'Ahri e Akali, as duas vozes de 2018, juntas de novo.',
      },
      xl307wZk41E: {
        quem: 'com DJ Sona · Sophie Powers, Sorana e Royal & the Serpent',
        nota: 'O encontro com DJ Sona, lançado em 5 de novembro.',
      },
      RkID8_gnTxw: {
        quem: 'MIYEON, SOYEON, Bea Miller e Wolftyla',
        nota: 'O single que anunciou a volta em 2020, antes do EP ALL OUT.',
      },
      '3VTkBuxU4yk': {
        quem: 'Madison Beer, MIYEON, SOYEON, Lexie Liu, Jaira Burns e Seraphine',
        nota: 'Lançado no fim de outubro de 2020, antes da final do Mundial.',
      },
      xoWxv2yZXLQ: {
        quem: 'Madison Beer e Kim Petras',
        nota: 'Evelynn no escuro, num vídeo só dela.',
      },
      E_PbH5y70Tc: {
        quem: 'Aluna, Wolftyla e Bekuh BOOM',
        nota: 'Kai’Sa conduz a dançarina Bailey Sok por uma coreografia nova.',
      },
      WW1BpABbzHs: {
        quem: 'TWICE, Bekuh BOOM e Annika Wells',
        nota: 'Ahri revisita o caminho que a levou ao palco.',
      },
      UOxkGD8qRB4: {
        quem: 'Madison Beer, MIYEON, SOYEON e Jaira Burns',
        nota: 'A estreia do grupo, apresentada ao vivo na abertura do Mundial de 2018, em Incheon. Foi o único vídeo da era.',
      },
    },
  },
  fas: {
    rotulo: 'Feito por fãs',
    titulo: 'O fogo',
    tituloEm: 'se espalhou',
    texto:
      'Desenhos, pinturas e cosplays de quem não esperou o próximo clipe para criar. Cada obra aparece direto do perfil de quem fez, com o crédito.',
    nota: 'Postagem pública incorporada do Instagram. Todos os direitos são de quem criou. Se você é o autor e prefere que ela saia daqui, fale com a gente.',
    abrirPost: (autor) => `Abrir no Instagram o post de ${autor}`,
    postDe: 'Post de',
    verNoInstagram: 'Ver no Instagram',
    verMais: 'Ver mais posts',
    convite: {
      selo: 'Convite',
      titulo: 'Sua arte aqui',
      texto:
        'Fez arte ou cosplay das quatro? Mande o link do post com o seu @. O crédito é sempre seu.',
      botao: 'Enviar obra',
      assunto: 'Envio de obra – Fire After Ashes',
      corpo: [
        'Link da obra (post público no Instagram):',
        'Meu @:',
        'Personagem(ns):',
        'Autorizo a publicação no Fire After Ashes, projeto de fã sem fins lucrativos, com crédito ao meu @: sim',
      ].join('\n'),
    },
  },
  coracao: {
    rotulo: 'Interlúdio',
    // antes do empurrão, e depois do clarão
    fraseAntes: 'Seis anos de espera.',
    fraseDepois: 'Três minutos e vinte e seis segundos de fogo.',
  },
  assista: {
    rotulo: 'Assista',
    titulo: 'O clipe inteiro',
    apoio: 'No canal oficial do League of Legends, em 4K a 60 quadros.',
    botao: 'Assistir',
    botaoEm: 'o clipe',
  },
  rodape: {
    projeto: 'Projeto de fã, gratuito e não comercial.',
    clipeOficial: 'Clipe oficial',
    creditos:
      'Personagens, música e clipe pertencem à Riot Games. Animação do clipe: Fortiche. Obras de fãs: créditos em cada peça.',
    remocao: 'Fez uma obra que aparece aqui e quer tirá-la do ar?',
    contato: 'Fale com a gente.',
    assuntoRemocao: 'Remoção de obra – Fire After Ashes',
    criadoPor: 'Criado por',
    email: 'E-mail',
    imagemAlt: 'As quatro em close de grupo, em vermelho monocromático',
  },
};
