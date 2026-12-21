from enum import Enum


class UserRole(str, Enum):
    ENSEIGNANT = "ENSEIGNANT"
    ETUDIANT = "ETUDIANT"


class QuestionDifficulte(str, Enum):
    FACILE = "FACILE"
    MOYEN = "MOYEN"
    DIFFICILE = "DIFFICILE"


class QuestionSource(str, Enum):
    MANUEL = "MANUEL"
    CSV = "CSV"
    OPENTDB = "OPENTDB"


class TentativeStatut(str, Enum):
    EN_COURS = "EN_COURS"
    CORRIGEE = "CORRIGEE"
    EXPIREE = "EXPIREE"
