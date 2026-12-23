// Firefly.ino: textos fixos da interface em PT e EN. tx() lê os textos {pt, en} do conteúdo.
let lang = 'pt';
export const getLang = () => lang;
export function setLang(l) { lang = l === 'en' ? 'en' : 'pt'; document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR'; }
export const tx = o => o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.pt ?? '');
export const L = (pt, en) => lang === 'en' ? en : pt;

const T = {
  pt: {
    titulo: 'Curso de Arduino e eletrônica grátis, jogando, do zero · Firefly.ino',
    voltarCF: 'Voltar para a Code Fauna', inicio: 'Início', revisao: 'Revisão', caderno: 'Caderno', ajustes: 'Ajustes', fechar: 'Fechar',
    entrar: 'Entrar', sair: 'Sair', conta: 'Conta',
    oi1: 'Oi! Eu sou a Firefly, um vaga-lume. A mata aqui é uma placa de circuito e as luzes se apagaram.',
    oi2: 'Cada mundo acende um pedaço dela: primeiro um LED, depois sensores, motores e uma estação inteira.',
    oi3: 'Errar não queima nada: aqui o circuito é simulado. Vamos acender a primeira luz?',
    voltaDe: 'Que bom te ver de novo. A próxima luz a acender é o mundo {m}.', tudoFeito: 'A mata inteira está acesa. Você completou o Firefly.ino!',
    comecar: 'Começar a jornada', continuar: 'Continuar: {l}', jaSei: 'Já sei um pouco', verMapa: 'Ver o mapa',
    nivel: 'Nível {n}', xpFalta: '{a} de {b} XP para o nível {n}', sequencia: 'dias seguidos', xpTotal: 'XP', licoesFeitas: 'lições',
    metaSemana: 'Meta da semana', metaDias: '{a} de {b} dias', metaDefinir: 'Definir meta', metaN: '{n} dias',
    mapaTitulo: 'O mapa da placa', mapaLead: 'Dezoito mundos, da primeira faísca ao projeto final. Cada mundo concluído acende um LED na trilha de cobre.',
    ato1: 'Ato I · Clareira', ato2: 'Ato II · Riacho', ato3: 'Ato III · Mata', ato4: 'Ato IV · Torre',
    mundoN: 'Mundo {n}', travado: 'Conclua o mundo anterior para abrir', aberto: 'Aberto', feito: 'Aceso',
    licoesDoMundo: 'Lições de {m}', licaoN: 'Lição {n}', fechada: 'Fechada', fechado: 'Fechado', concluida: 'Concluída', nova: 'Nova',
    conquistas: 'Conquistas', rodape: 'Firefly.ino faz parte da Code Fauna. Gratuito e open source.', privacidade: 'Privacidade', termos: 'Termos', ementa: 'Ementa', codigo: 'Código no GitHub',
    verificar: 'Verificar', continuarBtn: 'Continuar', concluir: 'Concluir', tentarDeNovo: 'Tentar de novo',
    passoDe: '{a}/{b}', fecharLicao: 'Fechar a lição e voltar ao mapa',
    dica: 'Preciso de uma dica', dicaMais: 'Mais uma dica (falta {n})', semDicas: 'Sem mais dicas', dicaN: 'Dica {n}',
    certo: 'Certo!', quase: 'Ainda não', escolhaUma: 'Escolha uma opção.', digiteNumero: 'Escreva um número, como 220 ou 2,5.', preencha: 'Escolha uma opção em cada lacuna.',
    casoNovo: 'Caso novo', casoNovoTx: 'A mesma ideia, em outro lugar. Tente sem dica.',
    fimTitulo: 'Lição concluída', fimXp: '+{n} XP', fimRegra: 'Regra para o caderno', fimProxima: 'Seguir', fimMapa: 'Mapa',
    mundoAceso: 'Mundo {n} aceso!', mundoAcesoTx: 'Mais um LED brilha na trilha de cobre.',
    diagTitulo: 'Já sei um pouco', diagLead: 'Responda 2 ou 3 perguntas de cada mundo. Acertou tudo, o mundo fica liberado e você pode seguir adiante. Errar não perde nada.',
    diagMundo: 'Teste do mundo {n}: {m}', diagOk: 'Você já domina {m}. O mundo seguinte está liberado.', diagNao: 'Vale fazer as lições de {m}. Foi liberado tudo até ele.',
    diagEscolher: 'Até onde você quer testar?', diagComecar: 'Testar até aqui',
    revTitulo: 'Revisão', revLead: 'Perguntas das lições que você já fez, voltando no tempo certo: quem acerta de primeira espera mais para voltar; quem erra volta logo.',
    revVazia: 'Ainda não há nada para revisar hoje. Faça uma lição e volte amanhã.', revComecar: 'Revisar {n} perguntas', revFim: 'Revisão do dia feita!', revAcertos: '{a} de {b} de primeira',
    cadTitulo: 'Caderno de campo', cadLead: 'As palavras e as regras de cada lição que você concluiu. Para consultar quando precisar.', cadVazio: 'O caderno enche conforme você conclui as lições.', regra: 'Regra',
    textoMaior: 'Texto maior', animacoes: 'Animações', sons: 'Sons', metricas: 'Métricas anônimas (ajudam a melhorar o jogo)', apagar: 'Apagar meu progresso neste aparelho', apagarQ: 'Tem certeza? Clique de novo para apagar.', apagado: 'Progresso apagado.',
    idioma: 'Idioma', erroCarregar: 'Não deu para abrir esta parte. Tente atualizar a página.', carregando: 'Carregando…',
    quemFirefly: 'Firefly', quemZeca: 'Zeca, o grilo', quemDita: 'Vó Dita, a mariposa',
    simulado: 'Circuito simulado', fig: 'Figura',
    certificado: 'Certificado', certLead: 'Conclua as {n} lições para emitir o certificado da Code Fauna, com código de validação.',
  },
  en: {
    titulo: 'Free Arduino and electronics course, as a game, from scratch · Firefly.ino',
    voltarCF: 'Back to Code Fauna', inicio: 'Home', revisao: 'Review', caderno: 'Notebook', ajustes: 'Settings', fechar: 'Close',
    entrar: 'Sign in', sair: 'Sign out', conta: 'Account',
    oi1: 'Hi! I\'m Firefly. This forest is a circuit board and its lights have gone out.',
    oi2: 'Each world lights up a piece of it: first an LED, then sensors, motors and a whole station.',
    oi3: 'Mistakes burn nothing here: the circuit is simulated. Shall we light the first one?',
    voltaDe: 'Good to see you again. The next light to turn on is the {m} world.', tudoFeito: 'The whole forest is lit. You finished Firefly.ino!',
    comecar: 'Start the journey', continuar: 'Continue: {l}', jaSei: 'I know a bit', verMapa: 'See the map',
    nivel: 'Level {n}', xpFalta: '{a} of {b} XP to level {n}', sequencia: 'day streak', xpTotal: 'XP', licoesFeitas: 'lessons',
    metaSemana: 'Weekly goal', metaDias: '{a} of {b} days', metaDefinir: 'Set a goal', metaN: '{n} days',
    mapaTitulo: 'The board map', mapaLead: 'Eighteen worlds, from the first spark to the final project. Each finished world lights an LED on the copper trail.',
    ato1: 'Act I · Clearing', ato2: 'Act II · Stream', ato3: 'Act III · Forest', ato4: 'Act IV · Tower',
    mundoN: 'World {n}', travado: 'Finish the previous world to open it', aberto: 'Open', feito: 'Lit',
    licoesDoMundo: 'Lessons in {m}', licaoN: 'Lesson {n}', fechada: 'Locked', fechado: 'Locked', concluida: 'Done', nova: 'New',
    conquistas: 'Achievements', rodape: 'Firefly.ino is part of Code Fauna. Free and open source.', privacidade: 'Privacy', termos: 'Terms', ementa: 'Syllabus', codigo: 'Code on GitHub',
    verificar: 'Check', continuarBtn: 'Continue', concluir: 'Finish', tentarDeNovo: 'Try again',
    passoDe: '{a}/{b}', fecharLicao: 'Close the lesson and go back to the map',
    dica: 'I need a hint', dicaMais: 'One more hint ({n} left)', semDicas: 'No more hints', dicaN: 'Hint {n}',
    certo: 'Right!', quase: 'Not yet', escolhaUma: 'Pick an option.', digiteNumero: 'Type a number, such as 220 or 2.5.', preencha: 'Pick an option in every blank.',
    casoNovo: 'New case', casoNovoTx: 'The same idea, somewhere else. Try it without a hint.',
    fimTitulo: 'Lesson complete', fimXp: '+{n} XP', fimRegra: 'Rule for the notebook', fimProxima: 'Next', fimMapa: 'Map',
    mundoAceso: 'World {n} is lit!', mundoAcesoTx: 'One more LED shines on the copper trail.',
    diagTitulo: 'I know a bit', diagLead: 'Answer 2 or 3 questions per world. Get them all right and the world unlocks so you can move on. Mistakes cost nothing.',
    diagMundo: 'World {n} check: {m}', diagOk: 'You already know {m}. The next world is unlocked.', diagNao: 'The lessons in {m} are worth doing. Everything up to it is unlocked.',
    diagEscolher: 'How far do you want to test?', diagComecar: 'Test up to here',
    revTitulo: 'Review', revLead: 'Questions from lessons you have done, coming back at the right time: get it right first time and it waits longer; miss it and it comes back soon.',
    revVazia: 'Nothing to review today. Do a lesson and come back tomorrow.', revComecar: 'Review {n} questions', revFim: 'Today\'s review is done!', revAcertos: '{a} of {b} first time',
    cadTitulo: 'Field notebook', cadLead: 'The words and rules from each lesson you finished, to look up whenever you need.', cadVazio: 'The notebook fills up as you finish lessons.', regra: 'Rule',
    textoMaior: 'Larger text', animacoes: 'Animations', sons: 'Sounds', metricas: 'Anonymous metrics (help improve the game)', apagar: 'Erase my progress on this device', apagarQ: 'Are you sure? Click again to erase.', apagado: 'Progress erased.',
    idioma: 'Language', erroCarregar: 'Could not open this part. Try reloading the page.', carregando: 'Loading…',
    quemFirefly: 'Firefly', quemZeca: 'Zeca, the cricket', quemDita: 'Granny Dita, the moth',
    simulado: 'Simulated circuit', fig: 'Figure',
    certificado: 'Certificate', certLead: 'Finish all {n} lessons to issue the Code Fauna certificate, with a validation code.',
  },
};

export function t(chave, vars = {}) {
  let s = T[lang][chave] ?? T.pt[chave] ?? chave;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// Número no formato do idioma (vírgula em PT)
export const num = (n, casas) => {
  const v = casas == null ? n : Number(n.toFixed(casas));
  return v.toLocaleString(lang === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 3 });
};
