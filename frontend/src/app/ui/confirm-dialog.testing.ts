// Aide pour les tests : répond au dialogue de confirmation ouvert par ConfirmDialog.ask().
// Le dialogue est attaché à <body>, hors de la fixture de la page testée.
export async function answerConfirm(accept = true): Promise<void> {
  const selector = `app-confirm-dialog [data-${accept ? 'confirm' : 'cancel'}]`;
  const button = document.querySelector<HTMLButtonElement>(selector);
  if (!button) throw new Error('Aucun dialogue de confirmation ouvert');
  button.click();
  // Le dialogue joue son animation de sortie avant de répondre
  await new Promise((resolve) => setTimeout(resolve, 300));
}
