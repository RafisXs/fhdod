// Amplia a faixa permitida, sem alterar notas ou respostas históricas.
const ANTERIOR = 'Em uma escala de 1 a 10, qual é a probabilidade de você recomendar este hospital a um familiar ou amigo?';
const NOVO = 'Em uma escala de 0 a 10, qual é a probabilidade de você recomendar este hospital a um familiar ou amigo?';
async function migrarNps(c) {
  const [checks] = await c.query("SELECT CHECK_CLAUSE AS texto FROM information_schema.CHECK_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'ck_avaliacoes_nps'");
  const texto = checks.length ? String(checks[0].texto).replace(/`/g, '') : '';
  let mudou = false;
  if (!checks.length || !/between\s+0\s+and\s+10/i.test(texto)) {
    await c.query('ALTER TABLE avaliacoes ' + (checks.length ? 'DROP CHECK ck_avaliacoes_nps, ' : '') + 'ADD CONSTRAINT ck_avaliacoes_nps CHECK (nps BETWEEN 0 AND 10)');
    mudou = true;
  }
  const [updated] = await c.query("UPDATE perguntas SET texto = ? WHERE tipo = 'nps' AND BINARY texto IN (?, ?)", [NOVO, ANTERIOR, 'De 1 a 10, qual a chance de você recomendar o hospital a um amigo ou familiar?']);
  return mudou || updated.affectedRows > 0;
}
module.exports = { migrarNps };
