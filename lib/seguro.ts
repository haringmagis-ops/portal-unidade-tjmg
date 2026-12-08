/** Executa a leitura; se falhar, devolve null (a página mostra aviso em vez de quebrar). */
export async function seguro<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    console.error("[portal] falha ao ler dados:", e);
    return null;
  }
}
