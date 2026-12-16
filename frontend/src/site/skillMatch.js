/** Links Skills-tab labels to project tags so skills can filter projects and the skill map can draw connections. */

const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9+#]/g, '');

/** Skill label → project tag(s) it stands for, where the names differ. */
const SKILL_TO_TAGS = {
  'Express.js': ['Express'],
  'REST APIs': ['REST API'],
  'MapLibre GL': ['MapLibre'],
  'HTML/CSS': ['HTML', 'CSS'],
  AWS: ['AWS S3'],
  SQL: ['MySQL', 'SQLite'],
  'Agentic Workflows': ['Agentic AI'],
  LLM: ['Ollama'],
  'Keycloak (OAuth2/RBAC)': ['Keycloak'],
};

export function skillTagKeys(skill) {
  return (SKILL_TO_TAGS[skill] || [skill]).map(normalize);
}

export function projectUsesSkill(project, skill) {
  const keys = skillTagKeys(skill);
  return (project.tags || []).some((tag) => keys.includes(normalize(tag)));
}

export function projectsForSkill(projects, skill) {
  if (!skill) return [];
  return projects.filter((project) => projectUsesSkill(project, skill));
}
