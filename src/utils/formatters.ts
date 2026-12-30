import type { Category, ShoppingItem, ShoppingList } from '../types/shopping';

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatListForShare(
  list: ShoppingList,
  categories: Category[],
  items: ShoppingItem[]
): string {
  const listCategories = categories
    .filter((c) => c.listId === list.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  let grandTotal = 0;
  const sections: string[] = [`🛒 *${list.name}*\n`];

  for (const category of listCategories) {
    const catItems = items.filter((i) => i.categoryId === category.id);
    if (catItems.length === 0) continue;

    const sorted = [...catItems].sort((a, b) =>
      a.isCompleted === b.isCompleted ? a.createdAt - b.createdAt : a.isCompleted ? 1 : -1
    );

    const lines: string[] = [];
    const iconPrefix = category.icon ? `${category.icon} ` : '';
    lines.push(`${iconPrefix}*${category.name}*`);

    for (const item of sorted) {
      const subtotal = item.price * (item.quantity > 0 ? item.quantity : 1);
      grandTotal += subtotal;
      const check = item.isCompleted ? '[x]' : '[ ]';
      const qty = item.unit === 'un' || item.unit === 'x' ? `${item.quantity}x` : `${item.quantity}${item.unit}`;
      lines.push(`${check} ${qty} ${item.name} - ${formatCurrency(subtotal)}`);
    }

    sections.push(lines.join('\n'));
  }

  const uncategorized = items.filter(
    (i) => i.listId === list.id && !listCategories.some((c) => c.id === i.categoryId)
  );
  if (uncategorized.length > 0) {
    const lines = ['📦 *Outros Itens*'];
    for (const item of uncategorized) {
      const subtotal = item.price * (item.quantity > 0 ? item.quantity : 1);
      grandTotal += subtotal;
      const check = item.isCompleted ? '[x]' : '[ ]';
      const qty = item.unit === 'un' ? `${item.quantity}x` : `${item.quantity}${item.unit}`;
      lines.push(`${check} ${qty} ${item.name} - ${formatCurrency(subtotal)}`);
    }
    sections.push(lines.join('\n'));
  }

  sections.push(`💰 *Total Estimado:* ${formatCurrency(grandTotal)}`);
  return sections.join('\n\n');
}

export async function shareList(
  list: ShoppingList,
  categories: Category[],
  items: ShoppingItem[]
): Promise<{ sharedViaNative: boolean; text: string }> {
  const text = formatListForShare(list, categories, items);
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({
        title: `Lista de Compras: ${list.name}`,
        text,
      });
      return { sharedViaNative: true, text };
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        console.warn('Native share failed or dismissed, fallback to modal', err);
      }
    }
  }
  return { sharedViaNative: false, text };
}
