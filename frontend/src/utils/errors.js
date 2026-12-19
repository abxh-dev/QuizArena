export class ApiError extends Error {
  constructor({ status = 0, message, detail = null, fieldErrors = {}, data = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
    this.data = data;
  }
}

const STATUS_MESSAGES = {
  400: 'Requête invalide. Vérifiez les données saisies.',
  401: 'Identifiants invalides ou session expirée. Veuillez vous reconnecter.',
  403: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
  404: 'La ressource demandée est introuvable.',
  409: 'Un conflit est survenu avec une ressource existante.',
  422: 'Les données envoyées ne respectent pas le format attendu.',
  500: 'Erreur interne du serveur. Veuillez réessayer plus tard.',
  502: 'Le serveur est temporairement injoignable.',
  503: 'Le service est temporairement indisponible. Réessayez dans quelques instants.',
  504: 'Le serveur met trop de temps à répondre.',
};

function translateValidationMessage(msg = '') {
  const lower = msg.toLowerCase();
  if (lower.includes('field required') || lower.includes('missing')) {
    return 'Ce champ est obligatoire.';
  }
  if (lower.includes('valid email') || lower.includes('email')) {
    return 'Adresse e-mail invalide.';
  }
  if (lower.includes('at least') && lower.includes('character')) {
    return 'Ce champ est trop court.';
  }
  if (lower.includes('greater than') || lower.includes('ensure this value is greater')) {
    return 'La valeur doit être supérieure au minimum autorisé.';
  }
  return msg;
}

export function normalizeApiError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  // Timeout axios
  if (error?.code === 'ECONNABORTED' || error?.message?.toLowerCase().includes('timeout')) {
    return new ApiError({
      status: 408,
      message: 'La requête a expiré (délai dépassé). Vérifiez votre connexion ou réessayez.',
    });
  }

  // Coupure réseau / serveur inaccessible
  if (!error?.response && error?.status === undefined) {
    return new ApiError({
      status: 0,
      message: 'Impossible de joindre le serveur. Vérifiez votre connexion internet.',
    });
  }

  const status = error?.response?.status ?? error?.status ?? 500;
  const data = error?.response?.data ?? error?.data ?? null;
  const detail = data?.detail ?? error?.detail ?? null;
  const fieldErrors = {};

  let message = STATUS_MESSAGES[status] || 'Une erreur inattendue est survenue.';

  if (typeof detail === 'string' && detail.trim()) {
    message = detail;
  } else if (Array.isArray(detail) && detail.length > 0) {
    const formattedParts = detail.map((item) => {
      const loc = Array.isArray(item.loc)
        ? item.loc.filter((part) => part !== 'body').join('.')
        : '';
      const translated = translateValidationMessage(item.msg || 'Valeur invalide');
      if (loc) {
        fieldErrors[loc] = translated;
        return `${loc} : ${translated}`;
      }
      return translated;
    });
    message = formattedParts.join(' • ');
  } else if (typeof data?.message === 'string' && data.message.trim()) {
    message = data.message;
  } else if (typeof error?.message === 'string' && error.status) {
    message = error.message;
  }

  return new ApiError({ status, message, detail, fieldErrors, data });
}

export function getErrorMessage(error, fallback = 'Une erreur est survenue.') {
  const normalized = normalizeApiError(error);
  return normalized.message || fallback;
}
