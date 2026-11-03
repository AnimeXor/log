import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { App } from '../src/App';
import { SettingsProvider } from '../src/lib/settings';
import { LESSONS } from '../src/data';
import { VISUALS } from '../src/visuals/registry';
import type { VisualId } from '../src/data/types';

function mount(hash: string) {
  window.location.hash = hash;
  return render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  );
}

afterEach(() => {
  cleanup();
  try {
    window.localStorage.clear();
  } catch {
    /* ignore */
  }
});

describe('every study mode renders', () => {
  for (const h of ['#/', '#/review', '#/recall', '#/quiz', '#/glossary', '#/coverage', '#/story/p1s01/0']) {
    it(h, () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mount(h);
      expect(screen.queryByText(/could not be displayed/i)).toBeNull();
      expect(errSpy).not.toHaveBeenCalled();
      errSpy.mockRestore();
    });
  }
});

describe('every lecture section renders without crashing, with its diagrams', () => {
  for (const l of LESSONS) {
    it(`${l.section.id} ${l.section.title}`, () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { container } = mount(`#/learn/${l.section.id}`);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(l.section.title);
      expect(container.querySelectorAll('figure.diagram').length).toBeGreaterThanOrEqual(l.unit?.visuals?.length ? 1 : 0);
      expect(screen.queryByText(/could not be displayed/i)).toBeNull();
      // the full lecture record for the section is present
      expect(container.querySelectorAll('ol.record > li').length).toBe(l.section.entries.length);
      expect(errSpy).not.toHaveBeenCalled();
      errSpy.mockRestore();
    });
  }
});

describe('every registered visual renders in isolation', () => {
  for (const id of Object.keys(VISUALS) as VisualId[]) {
    it(id, async () => {
      const C = VISUALS[id];
      const { container, findByText } = render(<C />);
      if (/3d$/.test(id)) {
        // jsdom has no WebGL: the 3-D view must load and fall back gracefully with an explanation
        expect(await findByText(/WebGL/, {}, { timeout: 15000 })).toBeTruthy();
        expect(container.querySelector('figure.diagram')).not.toBeNull();
      } else expect(container.querySelector('svg')).not.toBeNull();
    }, 20000);
  }
});

describe('interactions', () => {
  it('playback “next step” advances the synchronized caption', () => {
    const { container } = mount('#/learn/p1s06');
    const fig = container.querySelector('figure.diagram')!;
    const before = fig.querySelector('.diagram__caption')!.textContent;
    fireEvent.click(fig.querySelector('[aria-label="Next step"]')!);
    const after = fig.querySelector('.diagram__caption')!.textContent;
    expect(after).not.toBe(before);
    expect(after).toMatch(/Step 2\/6/);
  });

  it('scrubbing sets the visible state (reversible)', () => {
    const { container } = mount('#/learn/p1s04');
    const fig = container.querySelector('figure.diagram')!;
    const scrub = fig.querySelector('input[aria-label="Timeline scrubber"]') as HTMLInputElement;
    fireEvent.change(scrub, { target: { value: '20' } });
    expect(fig.querySelector('.diagram__caption')!.textContent).toMatch(/Drainage points inward/);
    fireEvent.change(scrub, { target: { value: '1' } });
    expect(fig.querySelector('.diagram__caption')!.textContent).toMatch(/Intact kidney/);
  });

  it('selecting a structure shows its info panel; quiz-me mode grades clicks', () => {
    const { container } = mount('#/learn/p1s06');
    const fig = container.querySelector('figure.diagram')!;
    const hot = fig.querySelector('[aria-label="Efferent arteriole"]')!;
    fireEvent.click(hot);
    expect(fig.querySelector('.info')!.textContent).toMatch(/Efferent arteriole/);
    fireEvent.click(screen.getAllByRole('radio', { name: 'Quiz me' })[0]!);
    const prompt = fig.querySelector('.diagram__quizq')!.textContent!;
    expect(prompt).toMatch(/Tap\/click the structure/);
    // labels are hidden in quiz mode (no answer leakage)
    expect(fig.querySelectorAll('.lbl').length).toBe(0);
    const anyHot = fig.querySelector('g.hot')!;
    fireEvent.click(anyHot);
    expect(fig.querySelector('.fb')).not.toBeNull();
  });

  it('MCAT mode never removes lecture content', () => {
    const { container } = mount('#/learn/p1s08');
    const n = LESSONS.find((l) => l.section.id === 'p1s08')!.section.entries.length;
    fireEvent.click(screen.getByRole('radio', { name: 'MCAT mode' }));
    expect(screen.getByLabelText('MCAT takeaway')).toBeTruthy();
    // asides hidden behind a toggle but the record and its toggle remain
    expect(container.querySelector('ol.record')).not.toBeNull();
    const toggle = screen.getByLabelText(/Show classroom asides/);
    fireEvent.click(toggle);
    expect(container.querySelectorAll('ol.record > li').length).toBe(n);
  });

  it('simple-language toggle switches explanation level and keeps the place', () => {
    mount('#/learn/p1s11');
    fireEvent.click(screen.getByRole('radio', { name: 'Explain like I’m 6' }));
    expect(screen.getByRole('heading', { name: 'Simple explanation' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/PCT/);
  });

  it('quiz: answering a question gives feedback and advances', () => {
    mount('#/quiz');
    fireEvent.click(screen.getByText(/The left renal vein is longer/));
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByText('Correct.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Next question/ }));
    expect(screen.getByText(/Question 2 of/)).toBeTruthy();
  });

  it('countercurrent model steps forward and back', () => {
    mount('#/learn/p1s12');
    const nextBtn = screen.getByRole('button', { name: /Next step \(Pump\)/ });
    fireEvent.click(nextBtn);
    expect(screen.getByRole('button', { name: /Next step \(Flow\)/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Step back/ }));
    expect(screen.getByRole('button', { name: /Next step \(Pump\)/ })).toBeTruthy();
  });

  it('Yusuf’s false shortcut toggle hides secretion and shows a warning', () => {
    mount('#/learn/p1s11');
    act(() => {
      fireEvent.click(screen.getByLabelText(/Yusuf’s shortcut/));
    });
    expect(document.querySelector('.fb--bad')?.textContent).toMatch(/Explicitly false shortcut/);
  });
});
