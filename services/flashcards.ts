import { supabase } from "./supabase";

export type Cartao = {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  source_page: number | null;
  interval_days: number;
  reps: number;
  lapses: number;
  due_at: string;
};

export type Nota = "errei" | "dificil" | "bom" | "facil";

export type Agendamento = {
  interval_days: number;
  reps: number;
  lapses: number;
  due_at: string;
  last_reviewed_at: string;
};

const DIA_MS = 24 * 60 * 60 * 1000;
const INTERVALO_MAXIMO = 180;

/*
  Agendamento simples (inspirado no SM-2):
  - Errei: volta amanha e zera a sequencia de acertos.
  - Dificil: cresce devagar (2 dias na primeira vez).
  - Bom: 4 dias na primeira vez e depois dobra.
  - Facil: 7 dias na primeira vez e depois cresce mais rapido.
*/
export function calcularAgendamento(
  cartao: Pick<Cartao, "interval_days" | "reps" | "lapses">,
  nota: Nota,
  agora: Date = new Date()
): Agendamento {
  const atual = Math.max(0, cartao.interval_days || 0);
  let intervalo = 1;
  let reps = cartao.reps;
  let lapses = cartao.lapses;

  if (nota === "errei") {
    intervalo = 1;
    reps = 0;
    lapses += 1;
  } else if (nota === "dificil") {
    intervalo = atual <= 0 ? 2 : Math.max(2, Math.round(atual * 1.3));
    reps += 1;
  } else if (nota === "bom") {
    intervalo = atual <= 0 ? 4 : Math.round(atual * 2);
    reps += 1;
  } else {
    intervalo = atual <= 0 ? 7 : Math.round(atual * 2.8);
    reps += 1;
  }

  intervalo = Math.min(INTERVALO_MAXIMO, Math.max(1, intervalo));

  return {
    interval_days: intervalo,
    reps,
    lapses,
    due_at: new Date(agora.getTime() + intervalo * DIA_MS).toISOString(),
    last_reviewed_at: agora.toISOString(),
  };
}

export function textoIntervalo(dias: number) {
  if (dias <= 1) return "amanhã";
  if (dias < 30) return `em ${dias} dias`;

  const meses = Math.round(dias / 30);
  return meses <= 1 ? "em 1 mês" : `em ${meses} meses`;
}

export async function salvarRevisao(
  cartaoId: string,
  agendamento: Agendamento
) {
  const { error } = await supabase
    .from("flashcards")
    .update(agendamento)
    .eq("id", cartaoId);

  return !error;
}

export async function carregarCartoesParaRevisar(
  materialId: string,
  limite = 30
): Promise<Cartao[]> {
  const { data, error } = await supabase
    .from("flashcards")
    .select(
      "id, deck_id, front, back, source_page, interval_days, reps, lapses, due_at"
    )
    .eq("material_id", materialId)
    .lte("due_at", new Date().toISOString())
    .order("due_at", { ascending: true })
    .limit(limite);

  if (error) {
    console.log("ERRO AO CARREGAR FLASHCARDS:", error);
    return [];
  }

  return (data ?? []) as Cartao[];
}

export type ResumoCartoes = {
  total: number;
  paraRevisar: number;
  novos: number;
};

export async function resumoCartoes(
  materialId: string
): Promise<ResumoCartoes> {
  const agora = new Date().toISOString();

  const [total, vencidos, novos] = await Promise.all([
    supabase
      .from("flashcards")
      .select("id", { count: "exact", head: true })
      .eq("material_id", materialId),
    supabase
      .from("flashcards")
      .select("id", { count: "exact", head: true })
      .eq("material_id", materialId)
      .lte("due_at", agora),
    supabase
      .from("flashcards")
      .select("id", { count: "exact", head: true })
      .eq("material_id", materialId)
      .is("last_reviewed_at", null),
  ]);

  return {
    total: total.count ?? 0,
    paraRevisar: vencidos.count ?? 0,
    novos: novos.count ?? 0,
  };
}
