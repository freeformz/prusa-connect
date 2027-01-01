import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { PRINTER_STATE_LABEL_KEY } from '../../../domain';
import { t } from '../../../i18n';
import { fakeDevice } from '../../../test/fakes';
import { dashboardContextOver, fakeCore } from '../fixtures';
import TileStory from '../tile-story.svelte';
import PrinterTile from './printer-tile.svelte';

describe('PrinterFace', () => {
  // On a narrow tile the server path gives way first, and the model and the
  // path share a baseline.
  it('keeps the model whole beside a long server path on a narrow tile', async () => {
    const { context } = dashboardContextOver(fakeCore().client, [
      {
        ...fakeDevice('remote', 'Workshop printer'),
        model: 'CORE One',
        source: {
          module: 'fractal',
          path: ['brno', 'zabovresky', 'dilna-sever', 'hala-b'],
        },
        state: { '/state': 'IDLE' },
      },
    ]);
    const screen = await render(TileStory, {
      props: {
        context,
        tile: PrinterTile,
        type: 'printer',
        config: { device: 'remote' },
      },
    });
    screen.container.style.inlineSize = '13rem';

    const model = screen.getByText('CORE One', { exact: true }).element();
    const path = screen.container.querySelector<HTMLElement>(
      '[data-slot="source-path"] [data-part="source-path-text"]',
    )!;
    await expect.poll(() => path.scrollWidth > path.clientWidth).toBe(true);
    expect(model.scrollWidth).toBeLessThanOrEqual(model.clientWidth);
    expect(
      Math.abs(
        model.getBoundingClientRect().bottom -
          path.getBoundingClientRect().bottom,
      ),
    ).toBeLessThan(1);
  });

  // Information about a printer is not its error, so it is not drawn as one.
  it.each([
    ['info', 'text-muted-foreground', 'printers.severity.info'],
    ['warning', 'text-destructive-text', 'printers.severity.warning'],
    ['error', 'text-destructive-text', 'printers.severity.error'],
  ] as const)(
    'writes the %s note of a printer in ERROR as %s',
    async (severity, tone, label) => {
      const { context } = dashboardContextOver(fakeCore().client, [
        {
          ...fakeDevice('p1', 'Workshop printer'),
          state: { '/state': 'ERROR' },
          issues: [
            { reason: 'some_reason', severity, detail: 'What it says.' },
          ],
        },
      ]);
      const screen = await render(TileStory, {
        props: {
          context,
          tile: PrinterTile,
          type: 'printer',
          config: { device: 'p1' },
        },
      });

      await expect.element(screen.getByText('What it says.')).toBeVisible();
      const line = screen.getByText('What it says.').element().closest('p');
      expect(line?.classList.contains(tone)).toBe(true);
      expect(line?.classList.contains('text-destructive-text')).toBe(
        severity !== 'info',
      );
      expect(line?.textContent).toContain(t(label));
      await expect
        .element(
          screen
            .getByText(t(PRINTER_STATE_LABEL_KEY.ERROR), { exact: true })
            .first(),
        )
        .toBeVisible();
    },
  );
});
