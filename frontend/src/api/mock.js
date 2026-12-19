import { useAuthStore } from '../store/authStore';
import { ApiError } from '../utils/errors';

const MOCK_DELAY_MS = 400;

function wait(ms = MOCK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getCurrentUser() {
  return useAuthStore.getState().user;
}

function requireUser() {
  const user = getCurrentUser();
  if (!user) {
    throw new ApiError({
      status: 401,
      message: 'Session expirée ou non authentifiée. Veuillez vous reconnecter.',
    });
  }
  return user;
}

function requireTeacher() {
  const user = requireUser();
  if (user.role !== 'ENSEIGNANT') {
    throw new ApiError({
      status: 403,
      message: 'Accès réservé aux enseignants.',
    });
  }
  return user;
}

function requireStudent() {
  const user = requireUser();
  if (user.role !== 'ETUDIANT') {
    throw new ApiError({
      status: 403,
      message: 'Accès réservé aux étudiants.',
    });
  }
  return user;
}

const initialDb = {
  users: [
    { id: 1, email: 'prof@quizarena.fr', password: 'password123', role: 'ENSEIGNANT' },
    { id: 2, email: 'etudiant@quizarena.fr', password: 'password123', role: 'ETUDIANT' },
    { id: 3, email: 'alice@quizarena.fr', password: 'password123', role: 'ETUDIANT' },
    { id: 4, email: 'karim@quizarena.fr', password: 'password123', role: 'ETUDIANT' },
  ],
  quizzes: [
    {
      id: 1,
      owner_id: 1,
      titre: 'Génie Logiciel — Architecture & Tests',
      duree_max_sec: 300,
      pts_bonne: 2,
      pts_mauvaise: -0.5,
      nb_facile: 2,
      nb_moyen: 2,
      nb_difficile: 1,
      publie: true,
    },
    {
      id: 2,
      owner_id: 1,
      titre: 'Bases de Données Relationnelles & SQL',
      duree_max_sec: 180,
      pts_bonne: 1,
      pts_mauvaise: 0,
      nb_facile: 2,
      nb_moyen: 1,
      nb_difficile: 0,
      publie: true,
    },
    {
      id: 3,
      owner_id: 1,
      titre: 'Algorithmique Avancée (Brouillon)',
      duree_max_sec: 600,
      pts_bonne: 3,
      pts_mauvaise: -1,
      nb_facile: 1,
      nb_moyen: 1,
      nb_difficile: 1,
      publie: false,
    },
  ],
  questions: [
    {
      id: 101,
      quiz_id: 1,
      enonce: 'Quel principe SOLID recommande que chaque classe ait une seule responsabilité ?',
      difficulte: 'FACILE',
      source: 'MANUELLE',
      choix: [
        { id: 1001, texte: 'Single Responsibility Principle (SRP)', est_correct: true },
        { id: 1002, texte: 'Open/Closed Principle (OCP)', est_correct: false },
        { id: 1003, texte: 'Liskov Substitution Principle (LSP)', est_correct: false },
        { id: 1004, texte: 'Dependency Inversion Principle (DIP)', est_correct: false },
      ],
    },
    {
      id: 102,
      quiz_id: 1,
      enonce: 'Quel outil permet de vérifier le style du code JavaScript avant exécution ?',
      difficulte: 'FACILE',
      source: 'MANUELLE',
      choix: [
        { id: 1005, texte: 'ESLint', est_correct: true },
        { id: 1006, texte: 'Docker', est_correct: false },
        { id: 1007, texte: 'PostgreSQL', est_correct: false },
      ],
    },
    {
      id: 103,
      quiz_id: 1,
      enonce:
        'Dans une pyramide des tests, quels tests doivent être les plus nombreux et rapides ?',
      difficulte: 'MOYEN',
      source: 'MANUELLE',
      choix: [
        { id: 1008, texte: 'Les tests unitaires', est_correct: true },
        { id: 1009, texte: 'Les tests end-to-end (E2E)', est_correct: false },
        { id: 1010, texte: 'Les tests manuels exploratoires', est_correct: false },
      ],
    },
    {
      id: 104,
      quiz_id: 1,
      enonce: 'Quel code HTTP indique un conflit avec l’état actuel d’une ressource ?',
      difficulte: 'MOYEN',
      source: 'CSV',
      choix: [
        { id: 1011, texte: '409 Conflict', est_correct: true },
        { id: 1012, texte: '401 Unauthorized', est_correct: false },
        { id: 1013, texte: '422 Unprocessable Entity', est_correct: false },
        { id: 1014, texte: '503 Service Unavailable', est_correct: false },
      ],
    },
    {
      id: 105,
      quiz_id: 1,
      enonce:
        'Pourquoi la durée d’un examen en ligne doit-elle être validée via une deadline serveur ?',
      difficulte: 'DIFFICILE',
      source: 'MANUELLE',
      choix: [
        {
          id: 1015,
          texte:
            'Pour empêcher la triche par manipulation de l’horloge client ou rechargement de page',
          est_correct: true,
        },
        {
          id: 1016,
          texte: 'Pour réduire l’utilisation mémoire du navigateur',
          est_correct: false,
        },
        {
          id: 1017,
          texte: 'Pour éviter d’utiliser JSON dans les requêtes HTTP',
          est_correct: false,
        },
      ],
    },
    {
      id: 201,
      quiz_id: 2,
      enonce: 'Quelle clause SQL permet de filtrer les groupes après un GROUP BY ?',
      difficulte: 'FACILE',
      source: 'MANUELLE',
      choix: [
        { id: 2001, texte: 'HAVING', est_correct: true },
        { id: 2002, texte: 'WHERE', est_correct: false },
        { id: 2003, texte: 'ORDER BY', est_correct: false },
      ],
    },
    {
      id: 202,
      quiz_id: 2,
      enonce: 'Quelle contrainte garantit l’unicité et la non-nullité d’une colonne identifiante ?',
      difficulte: 'FACILE',
      source: 'MANUELLE',
      choix: [
        { id: 2004, texte: 'PRIMARY KEY', est_correct: true },
        { id: 2005, texte: 'FOREIGN KEY', est_correct: false },
        { id: 2006, texte: 'DEFAULT', est_correct: false },
      ],
    },
    {
      id: 203,
      quiz_id: 2,
      enonce: 'Que signifie l’acronyme ACID pour une transaction ?',
      difficulte: 'MOYEN',
      source: 'MANUELLE',
      choix: [
        { id: 2007, texte: 'Atomicité, Cohérence, Isolation, Durabilité', est_correct: true },
        { id: 2008, texte: 'Accès, Contrôle, Indexation, Données', est_correct: false },
        { id: 2009, texte: 'Analyse, Compilation, Intégration, Déploiement', est_correct: false },
      ],
    },
  ],
  attempts: [],
  leaderboards: {
    1: [
      {
        rang: 1,
        etudiant: 'alice@quizarena.fr',
        score: 9.5,
        submitted_at: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        rang: 2,
        etudiant: 'karim@quizarena.fr',
        score: 7,
        submitted_at: new Date(Date.now() - 43200000).toISOString(),
      },
      {
        rang: 3,
        etudiant: 'nadia@quizarena.fr',
        score: 5,
        submitted_at: new Date(Date.now() - 18000000).toISOString(),
      },
    ],
    2: [
      {
        rang: 1,
        etudiant: 'karim@quizarena.fr',
        score: 3,
        submitted_at: new Date(Date.now() - 72000000).toISOString(),
      },
    ],
  },
  nextIds: {
    user: 10,
    quiz: 10,
    question: 500,
    choice: 5000,
    attempt: 100,
  },
};

const STORAGE_KEY = 'quizarena_mock_db_v1';

function loadDb() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Fallback to initialDb if storage unavailable
  }
  return clone(initialDb);
}

function saveDb(db) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in mock
  }
}

function serializeQuiz(quiz, questions) {
  const nbQuestions = questions.filter((q) => q.quiz_id === quiz.id).length;
  return {
    id: quiz.id,
    titre: quiz.titre,
    duree_max_sec: quiz.duree_max_sec,
    pts_bonne: quiz.pts_bonne,
    pts_mauvaise: quiz.pts_mauvaise,
    nb_facile: quiz.nb_facile,
    nb_moyen: quiz.nb_moyen,
    nb_difficile: quiz.nb_difficile,
    publie: quiz.publie,
    nb_questions: nbQuestions,
  };
}

function stripCorrectFlags(questions) {
  return questions.map((q) => ({
    id: q.id,
    enonce: q.enonce,
    difficulte: q.difficulte,
    choix: q.choix.map((c) => ({
      id: c.id,
      texte: c.texte,
    })),
  }));
}

const CSV_REQUIRED_HEADERS = ['enonce', 'choix1', 'choix2', 'bonne_reponse', 'difficulte'];
const CSV_CHOICE_HEADERS = ['choix1', 'choix2', 'choix3', 'choix4'];
const CSV_DIFFICULTY_ALIASES = {
  facile: 'FACILE',
  easy: 'FACILE',
  moyen: 'MOYEN',
  medium: 'MOYEN',
  difficile: 'DIFFICILE',
  hard: 'DIFFICILE',
};

async function readCsvTextUtf8(file) {
  const rawText =
    typeof file.arrayBuffer === 'function'
      ? new TextDecoder('utf-8').decode(await file.arrayBuffer())
      : await file.text();
  return rawText.replace(/^\uFEFF/, '');
}

function parseCsvLine(line, delimiter = ';') {
  const fields = [];
  let i = 0;
  const len = line.length;

  while (i <= len) {
    let fieldStart = i;
    while (fieldStart < len && line[fieldStart] === ' ') {
      fieldStart += 1;
    }

    if (fieldStart < len && line[fieldStart] === '"') {
      let pos = fieldStart + 1;
      let value = '';
      let closed = false;
      while (pos < len) {
        if (line[pos] === '"') {
          if (pos + 1 < len && line[pos + 1] === '"') {
            value += '"';
            pos += 2;
          } else {
            pos += 1;
            closed = true;
            break;
          }
        } else {
          value += line[pos];
          pos += 1;
        }
      }
      if (closed) {
        while (pos < len && line[pos] !== delimiter) {
          value += line[pos];
          pos += 1;
        }
      }
      fields.push(value.trim());
      if (pos < len && line[pos] === delimiter) {
        i = pos + 1;
        if (i === len) {
          fields.push('');
          break;
        }
      } else {
        break;
      }
    } else {
      const delimIdx = line.indexOf(delimiter, i);
      if (delimIdx === -1) {
        fields.push(line.slice(i).trim());
        break;
      }
      fields.push(line.slice(i, delimIdx).trim());
      i = delimIdx + 1;
      if (i === len) {
        fields.push('');
        break;
      }
    }
  }

  return fields;
}

function buildCsvHeaderIndex(headerLine) {
  const headers = parseCsvLine(headerLine, ';').map((h) => h.trim().toLowerCase());
  const headerIndex = Object.create(null);
  headers.forEach((name, idx) => {
    if (name && !(name in headerIndex)) {
      headerIndex[name] = idx;
    }
  });
  return headerIndex;
}

function getCsvField(cols, headerIndex, columnName) {
  const idx = headerIndex[columnName];
  if (idx === undefined || idx >= cols.length) {
    return '';
  }
  return cols[idx].trim();
}

function validateCsvRow(cols, headerIndex) {
  const enonce = getCsvField(cols, headerIndex, 'enonce').replace(/\s+/g, ' ').trim();
  if (!enonce) {
    return { error: 'Énoncé vide : la question doit contenir un texte.' };
  }

  const rawChoices = CSV_CHOICE_HEADERS.map((colName) => getCsvField(cols, headerIndex, colName));
  const nonEmptyChoices = rawChoices
    .map((texte, idx) => ({ texte, position: idx + 1 }))
    .filter((c) => c.texte !== '');

  if (nonEmptyChoices.length < 2) {
    return { error: 'Moins de 2 choix de réponse non vides.' };
  }

  const seenChoices = new Set();
  for (const choice of nonEmptyChoices) {
    if (seenChoices.has(choice.texte)) {
      return { error: 'Choix de réponse en double.' };
    }
    seenChoices.add(choice.texte);
  }

  const rawBonne = getCsvField(cols, headerIndex, 'bonne_reponse');
  if (!/^\d+$/.test(rawBonne)) {
    return {
      error: `Bonne réponse invalide "${rawBonne}" (numéro de choix attendu à partir de 1).`,
    };
  }

  const bonneNum = Number(rawBonne);
  if (bonneNum < 1 || bonneNum > rawChoices.length || !rawChoices[bonneNum - 1]) {
    return {
      error: `Bonne réponse hors plage ou correspondant à un choix vide (${rawBonne}).`,
    };
  }

  const rawDifficulte = getCsvField(cols, headerIndex, 'difficulte');
  const difficulte = CSV_DIFFICULTY_ALIASES[rawDifficulte.toLowerCase()];
  if (!difficulte) {
    return {
      error: `Difficulté inconnue "${rawDifficulte}" (attendu : FACILE, MOYEN ou DIFFICILE).`,
    };
  }

  return {
    question: {
      enonce,
      difficulte,
      choices: nonEmptyChoices.map((c) => ({
        texte: c.texte,
        est_correct: c.position === bonneNum,
      })),
    },
  };
}

export const mockApi = {
  async health() {
    await wait(200);
    return { status: 'ok' };
  },

  async register({ email, password, role }) {
    await wait();
    const db = loadDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new ApiError({
        status: 409,
        message: 'Cette adresse e-mail est déjà utilisée.',
      });
    }
    const newUser = {
      id: db.nextIds.user++,
      email: normalizedEmail,
      password,
      role: role === 'ENSEIGNANT' ? 'ENSEIGNANT' : 'ETUDIANT',
    };
    db.users.push(newUser);
    saveDb(db);
    return { id: newUser.id, email: newUser.email, role: newUser.role };
  },

  async login({ email, password }) {
    await wait();
    const db = loadDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );
    if (!user) {
      throw new ApiError({
        status: 401,
        message: 'E-mail ou mot de passe incorrect.',
      });
    }
    return {
      access_token: `mock-jwt-${user.id}-${Date.now()}`,
      token_type: 'bearer',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  },

  async getQuizzes() {
    await wait();
    const user = requireUser();
    const db = loadDb();
    const list =
      user.role === 'ENSEIGNANT'
        ? db.quizzes.filter((q) => q.owner_id === user.id)
        : db.quizzes.filter((q) => q.publie);
    return list.map((q) => serializeQuiz(q, db.questions));
  },

  async getQuiz(id) {
    await wait();
    const user = requireUser();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(id));
    if (!quiz) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    if (user.role === 'ENSEIGNANT' && quiz.owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    return serializeQuiz(quiz, db.questions);
  },

  async createQuiz(payload) {
    await wait();
    const user = requireTeacher();
    const db = loadDb();
    const newQuiz = {
      id: db.nextIds.quiz++,
      owner_id: user.id,
      titre: payload.titre,
      duree_max_sec: Number(payload.duree_max_sec),
      pts_bonne: Number(payload.pts_bonne),
      pts_mauvaise: Number(payload.pts_mauvaise),
      nb_facile: Number(payload.nb_facile),
      nb_moyen: Number(payload.nb_moyen),
      nb_difficile: Number(payload.nb_difficile),
      publie: Boolean(payload.publie),
    };
    db.quizzes.push(newQuiz);
    saveDb(db);
    return serializeQuiz(newQuiz, db.questions);
  },

  async updateQuiz(id, payload) {
    await wait();
    const user = requireTeacher();
    const db = loadDb();
    const idx = db.quizzes.findIndex((q) => q.id === Number(id));
    if (idx === -1) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    if (db.quizzes[idx].owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    db.quizzes[idx] = {
      ...db.quizzes[idx],
      ...payload,
      id: db.quizzes[idx].id,
      owner_id: db.quizzes[idx].owner_id,
    };
    saveDb(db);
    return serializeQuiz(db.quizzes[idx], db.questions);
  },

  async deleteQuiz(id) {
    await wait();
    const user = requireTeacher();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(id));
    if (!quiz) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    if (quiz.owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    db.quizzes = db.quizzes.filter((q) => q.id !== Number(id));
    db.questions = db.questions.filter((q) => q.quiz_id !== Number(id));
    saveDb(db);
    return null;
  },

  async getQuizQuestions(quizId) {
    await wait();
    const user = requireTeacher();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(quizId));
    if (!quiz) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    if (quiz.owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    return clone(db.questions.filter((q) => q.quiz_id === Number(quizId)));
  },

  async addQuestion(quizId, payload) {
    await wait();
    const user = requireTeacher();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(quizId));
    if (!quiz) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    if (quiz.owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    const correctCount = (payload.choix || []).filter((c) => c.est_correct).length;
    if (
      !payload.choix ||
      payload.choix.length < 2 ||
      payload.choix.length > 6 ||
      correctCount !== 1
    ) {
      throw new ApiError({
        status: 422,
        message: 'La question doit contenir entre 2 et 6 choix avec exactement 1 bonne réponse.',
      });
    }
    const newQuestion = {
      id: db.nextIds.question++,
      quiz_id: Number(quizId),
      enonce: payload.enonce,
      difficulte: payload.difficulte,
      source: 'MANUELLE',
      choix: payload.choix.map((c) => ({
        id: db.nextIds.choice++,
        texte: c.texte,
        est_correct: Boolean(c.est_correct),
      })),
    };
    db.questions.push(newQuestion);
    saveDb(db);
    return clone(newQuestion);
  },

  async deleteQuestion(questionId) {
    await wait();
    const user = requireTeacher();
    const db = loadDb();
    const question = db.questions.find((q) => q.id === Number(questionId));
    if (!question) {
      throw new ApiError({ status: 404, message: 'Question introuvable.' });
    }
    const quiz = db.quizzes.find((q) => q.id === question.quiz_id);
    if (quiz && quiz.owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    db.questions = db.questions.filter((q) => q.id !== Number(questionId));
    saveDb(db);
    return null;
  },

  async importCsv(quizId, file) {
    await wait(600);
    const user = requireTeacher();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(quizId));
    if (!quiz) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    if (quiz.owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    if (!file) {
      throw new ApiError({ status: 400, message: 'Aucun fichier CSV fourni.' });
    }

    const text = await readCsvTextUtf8(file);
    const rawLines = text.split(/\r\n|\n|\r/);
    while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') {
      rawLines.pop();
    }

    if (rawLines.length === 0 || !rawLines[0].trim()) {
      throw new ApiError({
        status: 400,
        message: "Le fichier CSV est vide ou ne contient pas d'en-tête.",
      });
    }

    const headerIndex = buildCsvHeaderIndex(rawLines[0]);
    const missingHeaders = CSV_REQUIRED_HEADERS.filter((col) => !(col in headerIndex));
    if (missingHeaders.length > 0) {
      throw new ApiError({
        status: 400,
        message: `En-tête CSV invalide (colonnes manquantes : ${missingHeaders.join(', ')}). Format attendu : enonce;choix1;choix2;choix3;choix4;bonne_reponse;difficulte`,
      });
    }

    const rejets = [];
    let total = 0;
    let acceptees = 0;

    for (let i = 1; i < rawLines.length; i += 1) {
      const line = rawLines[i];
      if (!line.trim()) {
        continue;
      }

      total += 1;
      const lineNum = i + 1;
      const cols = parseCsvLine(line, ';');
      const { error, question } = validateCsvRow(cols, headerIndex);

      if (error) {
        rejets.push({ ligne: lineNum, raison: error });
        continue;
      }

      db.questions.push({
        id: db.nextIds.question++,
        quiz_id: Number(quizId),
        enonce: question.enonce,
        difficulte: question.difficulte,
        source: 'CSV',
        choix: question.choices.map((c) => ({
          id: db.nextIds.choice++,
          texte: c.texte,
          est_correct: c.est_correct,
        })),
      });
      acceptees += 1;
    }

    saveDb(db);
    return {
      total,
      acceptees,
      rejets,
    };
  },

  async importOpenTdb(quizId, { amount, difficulty }) {
    await wait(600);
    const user = requireTeacher();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(quizId));
    if (!quiz) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    if (quiz.owner_id !== user.id) {
      throw new ApiError({ status: 403, message: "Vous n'êtes pas propriétaire de ce quiz." });
    }
    const count = Number(amount);
    if (count === 99) {
      throw new ApiError({
        status: 503,
        message: 'Le service externe Open Trivia DB est temporairement indisponible.',
      });
    }
    const diffMap = { easy: 'FACILE', medium: 'MOYEN', hard: 'DIFFICILE' };
    const mappedDiff = diffMap[difficulty] || 'MOYEN';

    for (let i = 0; i < count; i += 1) {
      db.questions.push({
        id: db.nextIds.question++,
        quiz_id: Number(quizId),
        enonce: `[OpenTDB #${i + 1}] Quelle affirmation correspond au protocole HTTP ?`,
        difficulte: mappedDiff,
        source: 'OPENTDB',
        choix: [
          {
            id: db.nextIds.choice++,
            texte: 'Protocole sans état client-serveur',
            est_correct: true,
          },
          { id: db.nextIds.choice++, texte: 'Système de fichiers distribué', est_correct: false },
          { id: db.nextIds.choice++, texte: 'Langage de requête SQL', est_correct: false },
        ],
      });
    }
    saveDb(db);
    return { acceptees: count };
  },

  async startAttempt(quizId) {
    await wait();
    const user = requireStudent();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(quizId));
    if (!quiz || !quiz.publie) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable ou non publié.' });
    }

    // Check existing in-progress attempt (409)
    const existing = db.attempts.find(
      (a) =>
        a.quiz_id === quiz.id &&
        a.user_id === user.id &&
        a.statut === 'EN_COURS' &&
        new Date(a.deadline).getTime() > Date.now()
    );
    if (existing) {
      throw new ApiError({
        status: 409,
        message: 'Vous avez déjà une tentative en cours pour ce quiz.',
        data: {
          detail: 'Vous avez déjà une tentative en cours pour ce quiz.',
          tentative_id: existing.id,
        },
      });
    }

    const pool = db.questions.filter((q) => q.quiz_id === quiz.id);
    const faciles = pool.filter((q) => q.difficulte === 'FACILE');
    const moyens = pool.filter((q) => q.difficulte === 'MOYEN');
    const difficiles = pool.filter((q) => q.difficulte === 'DIFFICILE');

    if (
      faciles.length < quiz.nb_facile ||
      moyens.length < quiz.nb_moyen ||
      difficiles.length < quiz.nb_difficile
    ) {
      throw new ApiError({
        status: 422,
        message: "Ce quiz ne contient pas encore assez de questions pour générer l'évaluation.",
      });
    }

    const selected = [
      ...faciles.slice(0, quiz.nb_facile),
      ...moyens.slice(0, quiz.nb_moyen),
      ...difficiles.slice(0, quiz.nb_difficile),
    ];

    const attemptId = db.nextIds.attempt++;
    const deadline = new Date(Date.now() + quiz.duree_max_sec * 1000).toISOString();

    const attempt = {
      id: attemptId,
      quiz_id: quiz.id,
      user_id: user.id,
      user_email: user.email,
      statut: 'EN_COURS',
      deadline,
      question_ids: selected.map((q) => q.id),
      score: null,
      details: null,
      submitted_at: null,
    };
    db.attempts.push(attempt);
    saveDb(db);

    return {
      tentative_id: attempt.id,
      deadline: attempt.deadline,
      questions: stripCorrectFlags(selected),
    };
  },

  async getAttempt(attemptId) {
    await wait();
    const user = requireUser();
    const db = loadDb();
    const attempt = db.attempts.find((a) => a.id === Number(attemptId));
    if (!attempt) {
      throw new ApiError({ status: 404, message: 'Tentative introuvable.' });
    }
    if (attempt.user_id !== user.id && user.role !== 'ENSEIGNANT') {
      throw new ApiError({ status: 403, message: 'Accès refusé à cette tentative.' });
    }

    if (attempt.statut === 'EN_COURS') {
      const questions = attempt.question_ids
        .map((qId) => db.questions.find((q) => q.id === qId))
        .filter(Boolean);
      return {
        tentative_id: attempt.id,
        quiz_id: attempt.quiz_id,
        deadline: attempt.deadline,
        questions: stripCorrectFlags(questions),
      };
    }

    return {
      id: attempt.id,
      quiz_id: attempt.quiz_id,
      statut: attempt.statut,
      score: attempt.score,
      submitted_at: attempt.submitted_at,
      details: clone(attempt.details || []),
    };
  },

  async submitAttempt(attemptId, reponses = {}) {
    await wait();
    const user = requireStudent();
    const db = loadDb();
    const attempt = db.attempts.find((a) => a.id === Number(attemptId));
    if (!attempt) {
      throw new ApiError({ status: 404, message: 'Tentative introuvable.' });
    }
    if (attempt.user_id !== user.id) {
      throw new ApiError({ status: 403, message: 'Accès refusé à cette tentative.' });
    }
    if (attempt.statut !== 'EN_COURS') {
      return { statut: attempt.statut, score: attempt.score };
    }

    const quiz = db.quizzes.find((q) => q.id === attempt.quiz_id);
    const isExpired = Date.now() > new Date(attempt.deadline).getTime() + 2000;
    const statut = isExpired ? 'EXPIREE' : 'CORRIGEE';

    let score = 0;
    const details = attempt.question_ids
      .map((qId) => db.questions.find((q) => q.id === qId))
      .filter(Boolean)
      .map((question) => {
        const givenId = reponses[String(question.id)] ?? reponses[question.id] ?? null;
        const givenChoice = question.choix.find((c) => c.id === Number(givenId)) || null;
        const correctChoice = question.choix.find((c) => c.est_correct) || null;
        const isCorrect = Boolean(
          givenChoice && correctChoice && givenChoice.id === correctChoice.id
        );

        let points = 0;
        if (givenChoice) {
          points = isCorrect ? quiz.pts_bonne : quiz.pts_mauvaise;
          score += points;
        }

        return {
          question_id: question.id,
          enonce: question.enonce,
          difficulte: question.difficulte,
          choix_donne_id: givenChoice ? givenChoice.id : null,
          choix_donne_texte: givenChoice ? givenChoice.texte : null,
          bonne_reponse_id: correctChoice ? correctChoice.id : null,
          bonne_reponse_texte: correctChoice ? correctChoice.texte : null,
          est_correct: isCorrect,
          points_obtenus: points,
        };
      });

    attempt.statut = statut;
    attempt.score = Number(score.toFixed(2));
    attempt.details = details;
    attempt.submitted_at = new Date().toISOString();

    const board = db.leaderboards[quiz.id] || [];
    const existingIdx = board.findIndex((entry) => entry.etudiant === user.email);
    const newEntry = {
      etudiant: user.email,
      score: attempt.score,
      submitted_at: attempt.submitted_at,
    };
    if (existingIdx >= 0) {
      if (attempt.score >= board[existingIdx].score) {
        board[existingIdx] = newEntry;
      }
    } else {
      board.push(newEntry);
    }
    board.sort((a, b) => b.score - a.score || new Date(a.submitted_at) - new Date(b.submitted_at));
    db.leaderboards[quiz.id] = board.map((entry, idx) => ({
      ...entry,
      rang: idx + 1,
    }));

    saveDb(db);
    return {
      statut: attempt.statut,
      score: attempt.score,
    };
  },

  async getLeaderboard(quizId) {
    await wait();
    requireUser();
    const db = loadDb();
    const quiz = db.quizzes.find((q) => q.id === Number(quizId));
    if (!quiz) {
      throw new ApiError({ status: 404, message: 'Quiz introuvable.' });
    }
    return clone(db.leaderboards[Number(quizId)] || []);
  },
};
