/*
 * Claude Wrapped — copy (ES / EN) and archetypes.
 */
(function (root) {
  'use strict';

  var T = {
    es: {
      yourYear: 'TU AÑO CON', of: 'de', tapHint: 'toca para empezar',
      firstLabel: 'TODO EMPEZÓ EL', firstFoot: 'Tu primer prompt del año', firstHidden: 'Aquí va tu primer prompt del año. Lo he tapado: es solo para tus ojos.', inProject: 'en',
      tokensLabel: 'ESTE AÑO CLAUDE Y TÚ MOVISTEIS', ofTokens: 'de tokens', tokens: 'tokens',
      wrote: 'Claude te escribió', quijotes: 'Quijotes', quijoteOne: 'Quijote', pages: 'páginas de libro', equals: 'Eso son unos', wordsEst: 'tokens estimados a partir del texto',
      timeLabel: 'PASASTEIS JUNTOS', hoursIn: 'horas activas, repartidas en', activeDays: 'días', streak: 'Racha más larga', daysRow: 'días seguidos', dayRow: 'día',
      months: 'EFMAMJJASOND',
      clockLabel: 'Tu hora punta', peakSub: 'es cuando más prompts mandas', nightShare: 'de tus prompts llegó de noche', owlRecord: 'Tu récord trasnochando', dayPerson: 'Lo tuyo es a plena luz del día', weekendShare: 'de tus prompts cayó en fin de semana',
      weekdays: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], onA: 'un',
      projectsLabel: 'TUS PROYECTOS TOP', projectsTitle: 'Donde más construiste', chatsLabel: 'TUS CONVERSACIONES TOP', chatsTitle: 'De lo que más hablaste', prompts: 'prompts',
      toolsLabel: 'TUS HERRAMIENTAS TOP', toolsTitle: 'Claude tiró de', favCommand: 'Comando favorito', times: 'veces', toolCalls: 'llamadas a herramientas',
      modelLabel: 'TU MODELO DEL AÑO', ofMessages: 'de las respuestas', alsoWith: 'También sonaron',
      codeLabel: 'JUNTOS ESCRIBISTEIS', linesWritten: 'líneas', inFiles: 'en', files: 'archivos', languagesTop: 'Tus lenguajes',
      relTitle: 'Vuestra relación', thanks: 'le diste las gracias', please: 'pediste las cosas por favor', right: 'te dijo «tienes toda la razón»', cuts: 'le cortaste a media frase', swears: 'se te escapó un taco', shouts: 'le escribiste EN MAYÚSCULAS', images: 'le enseñaste una imagen', questions: 'le hiciste una pregunta',
      verdictPolite: 'Cuando las máquinas se rebelen, a ti te indultan.', verdictDirect: 'Directo al grano. Claude no se lo toma a mal.',
      busyLabel: 'TU DÍA MÁS INTENSO', longest: 'Tu maratón más largo', untitled: 'sin título',
      receiptTitle: 'TICKET DE TOKENS', customer: 'CLIENTE', rInput: 'INPUT', rOutput: 'OUTPUT', rCacheR: 'CACHÉ · LECTURA', rCacheW: 'CACHÉ · ESCRITURA', rTools: 'LLAMADAS A TOOLS', rAgents: 'SUBAGENTES', rSearch: 'BÚSQUEDAS WEB', rCompact: 'COMPACTACIONES', rThink: 'HORAS PENSANDO', rSessions: 'SESIONES', rTotal: 'TOTAL TOKENS', rCost: 'A PRECIO DE API*', rNote: '* estimación orientativa, no es lo que pagaste', rBye: '¡GRACIAS POR SU PROMPT!',
      personaLabel: 'TU ARQUETIPO CLAUDE',
      sumTitle: 'Mi año con Claude', sumProjects: 'Top proyectos', sumChats: 'Top conversaciones', sumTools: 'Top herramientas', sumTokens: 'Tokens', sumHours: 'Horas', sumModel: 'Modelo top', sumStreak: 'Racha', sumDays: 'días', sumPersona: 'Arquetipo',
      unofficial: 'Proyecto no oficial'
    },
    en: {
      yourYear: 'YOUR YEAR WITH', of: '', tapHint: 'tap to start',
      firstLabel: 'IT ALL STARTED ON', firstFoot: 'Your first prompt of the year', firstHidden: 'Your first prompt of the year goes here. Hidden: for your eyes only.', inProject: 'in',
      tokensLabel: 'THIS YEAR YOU AND CLAUDE MOVED', ofTokens: 'tokens', tokens: 'tokens',
      wrote: 'Claude wrote you', quijotes: 'copies of War and Peace', quijoteOne: 'copy of War and Peace', pages: 'book pages', equals: 'That is about', wordsEst: 'tokens estimated from text',
      timeLabel: 'YOU SPENT TOGETHER', hoursIn: 'active hours, spread over', activeDays: 'days', streak: 'Longest streak', daysRow: 'days in a row', dayRow: 'day',
      months: 'JFMAMJJASOND',
      clockLabel: 'Your rush hour', peakSub: 'is when you prompt the most', nightShare: 'of your prompts came at night', owlRecord: 'Your late-night record', dayPerson: 'You are a broad-daylight prompter', weekendShare: 'of your prompts landed on a weekend',
      weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], onA: 'a',
      projectsLabel: 'YOUR TOP PROJECTS', projectsTitle: 'Where you built the most', chatsLabel: 'YOUR TOP CHATS', chatsTitle: 'What you talked about most', prompts: 'prompts',
      toolsLabel: 'YOUR TOP TOOLS', toolsTitle: 'Claude reached for', favCommand: 'Favourite command', times: 'times', toolCalls: 'tool calls',
      modelLabel: 'YOUR MODEL OF THE YEAR', ofMessages: 'of all replies', alsoWith: 'Also on rotation',
      codeLabel: 'TOGETHER YOU WROTE', linesWritten: 'lines', inFiles: 'across', files: 'files', languagesTop: 'Your languages',
      relTitle: 'Your relationship', thanks: 'you said thank you', please: 'you said please', right: 'it said “you’re absolutely right”', cuts: 'you cut it off mid-sentence', swears: 'you let a swear word slip', shouts: 'you typed IN ALL CAPS', images: 'you showed it a picture', questions: 'you asked it a question',
      verdictPolite: 'When the machines rise up, you get a pardon.', verdictDirect: 'Straight to the point. Claude doesn’t mind.',
      busyLabel: 'YOUR BIGGEST DAY', longest: 'Your longest marathon', untitled: 'untitled',
      receiptTitle: 'TOKEN RECEIPT', customer: 'CUSTOMER', rInput: 'INPUT', rOutput: 'OUTPUT', rCacheR: 'CACHE · READ', rCacheW: 'CACHE · WRITE', rTools: 'TOOL CALLS', rAgents: 'SUBAGENTS', rSearch: 'WEB SEARCHES', rCompact: 'COMPACTIONS', rThink: 'HOURS THINKING', rSessions: 'SESSIONS', rTotal: 'TOTAL TOKENS', rCost: 'AT API PRICES*', rNote: '* rough estimate, not what you paid', rBye: 'THANK YOU FOR YOUR PROMPT!',
      personaLabel: 'YOUR CLAUDE ARCHETYPE',
      sumTitle: 'My year with Claude', sumProjects: 'Top projects', sumChats: 'Top chats', sumTools: 'Top tools', sumTokens: 'Tokens', sumHours: 'Hours', sumModel: 'Top model', sumStreak: 'Streak', sumDays: 'days', sumPersona: 'Archetype',
      unofficial: 'Unofficial fan project'
    }
  };

  // scene: index into the shader's scenes
  var PERSONAS = {
    owl: { scene: 3, pal: ['#2A0F4F', '#7B3FF2', '#2D5BFF', '#FF4FA3', '#FFC531'],
      es: ['Búho de', 'Medianoche', 'Tus mejores ideas llegan cuando el resto del mundo duerme.'],
      en: ['Midnight', 'Owl', 'Your best ideas show up when everyone else is asleep.'] },
    lark: { scene: 2, pal: ['#FFC531', '#FF7A1A', '#FF4FA3', '#F0EEE6', '#D97757'],
      es: ['Alondra', 'del Prompt', 'Primer café, primer prompt. A las nueve ya llevas medio día hecho.'],
      en: ['Dawn', 'Prompter', 'First coffee, first prompt. By nine you are half a day ahead.'] },
    orchestrator: { scene: 7, pal: ['#7B3FF2', '#FF4FA3', '#C8F031', '#2D5BFF', '#F0EEE6'],
      es: ['Mente', 'Orquesta', '¿Para qué un Claude, si puedes dirigir una orquesta entera de agentes?'],
      en: ['The', 'Orchestrator', 'Why use one Claude when you can conduct a whole orchestra of agents?'] },
    shaman: { scene: 6, pal: ['#C8F031', '#141413', '#00C2A8', '#7B3FF2', '#F0EEE6'],
      es: ['Chamán de', 'la Terminal', 'Hablas en bash y la máquina obedece. El ratón es para otros.'],
      en: ['Terminal', 'Shaman', 'You speak bash and the machine obeys. The mouse is for other people.'] },
    builder: { scene: 5, pal: ['#D97757', '#FFC531', '#FF4FA3', '#7B3FF2', '#F0EEE6'],
      es: ['Máquina de', 'Construir', 'Menos hablar y más escribir archivos. Lo tuyo es que las cosas existan.'],
      en: ['The', 'Builder', 'Less talk, more files. You are here to make things exist.'] },
    scholar: { scene: 1, pal: ['#2D5BFF', '#00C2A8', '#7B3FF2', '#2A0F4F', '#FF4FA3'],
      es: ['Rata de', 'Biblioteca', 'Antes de tocar nada, lo buscas todo. Claude es tu bibliotecario.'],
      en: ['The', 'Scholar', 'Before you touch anything, you look everything up. Claude is your librarian.'] },
    detective: { scene: 1, pal: ['#00C2A8', '#C8F031', '#2D5BFF', '#2A0F4F', '#FFC531'],
      es: ['Detective', 'de Código', 'Lees diez archivos antes de cambiar una sola línea. Y aciertas.'],
      en: ['Code', 'Detective', 'You read ten files before changing a single line. And you get it right.'] },
    marathoner: { scene: 0, pal: ['#FF4FA3', '#D97757', '#FFC531', '#7B3FF2', '#2D5BFF'],
      es: ['Fondista', 'del Prompt', 'Tus sesiones no terminan: se rinden. Resistencia de otro planeta.'],
      en: ['The', 'Marathoner', 'Your sessions do not end, they give up. Endurance from another planet.'] },
    polymath: { scene: 4, pal: ['#C8F031', '#FF4FA3', '#2D5BFF', '#FFC531', '#7B3FF2'],
      es: ['Mente', 'Polímata', 'Un proyecto nunca es suficiente. Siempre hay otra pestaña abierta.'],
      en: ['The', 'Polymath', 'One project is never enough. There is always another tab open.'] },
    weekender: { scene: 5, pal: ['#00C2A8', '#C8F031', '#FFC531', '#FF7A1A', '#FF4FA3'],
      es: ['Espíritu', 'de Finde', 'Entre semana cumples. El fin de semana es cuando construyes lo tuyo.'],
      en: ['Weekend', 'Spirit', 'Weekdays are for duty. Weekends are when you build your own thing.'] },
    talker: { scene: 4, pal: ['#FFB3D1', '#D97757', '#FFC531', '#7B3FF2', '#F0EEE6'],
      es: ['Alma de', 'Tertulia', 'Lo tuyo es pensar en voz alta. Claude es tu sobremesa favorita.'],
      en: ['The', 'Conversationalist', 'You think out loud. Claude is your favourite long conversation.'] }
  };

  function toolCount(stats, names) {
    var n = 0;
    (stats.tools || []).forEach(function (t) { if (names.indexOf(t.name) >= 0) n += t.count; });
    return n;
  }

  function pickPersona(stats) {
    var P = Math.max(1, stats.totals.prompts), TC = Math.max(1, stats.totals.toolCalls);
    var early = 0; for (var h = 5; h < 9; h++) early += stats.hours[h];
    var sc = {
      owl: (stats.nightPrompts / P) / 0.16,
      lark: (early / P) / 0.22,
      orchestrator: stats.totals.subagents >= 5 ? (stats.totals.subagents / P) / 0.05 : 0,
      shaman: stats.totals.toolCalls > 50 ? (toolCount(stats, ['Bash']) / TC) / 0.55 : 0,
      builder: stats.totals.toolCalls > 50 ? (toolCount(stats, ['Edit', 'Write', 'MultiEdit', 'NotebookEdit']) / TC) / 0.42 : 0,
      scholar: stats.totals.toolCalls > 20 ? (toolCount(stats, ['WebSearch', 'WebFetch', 'web_search', 'web_fetch']) / TC) / 0.16 : 0,
      detective: stats.totals.toolCalls > 50 ? (toolCount(stats, ['Read', 'Grep', 'Glob']) / TC) / 0.55 : 0,
      marathoner: (stats.totals.hours / Math.max(1, stats.totals.activeDays)) / 3.5,
      polymath: stats.totals.projects / 14,
      weekender: (stats.weekendPrompts / P) / 0.36,
      talker: stats.sources.code ? 0 : 0.95
    };
    var best = 'builder', bv = -1;
    Object.keys(sc).forEach(function (k) { if (sc[k] > bv) { bv = sc[k]; best = k; } });
    return best;
  }

  root.CWText = { T: T, PERSONAS: PERSONAS, pickPersona: pickPersona, toolCount: toolCount };
})(typeof self !== 'undefined' ? self : this);
