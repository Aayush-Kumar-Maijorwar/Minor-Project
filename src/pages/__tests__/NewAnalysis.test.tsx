// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NewAnalysis from '../NewAnalysis';
import demoCasesData from '../../../public/demo/demo_cases.json';
import type { DemoCase } from '@/features/demoCases';
import type { Analysis } from '@/types';

const demoCases = demoCasesData as DemoCase[];

const runAnalysis = vi.fn();
vi.mock('@/services/inference', () => ({
  inferenceService: {
    listPatients: vi.fn().mockResolvedValue([]),
    createPatient: vi.fn().mockResolvedValue({ id: 'PT-1', mrn: 'MRN-1', name: 'Demo', age: 50, sex: 'male' }),
    getHealth: vi.fn().mockResolvedValue({
      status: 'ok',
      models: [
        { id: 'tb', modality: 'chestXray', condition: 'tuberculosis', state: 'loaded', simulatedOrFake: false },
        { id: 'malaria', modality: 'bloodSmearCell', condition: 'malaria', state: 'loaded', simulatedOrFake: false },
      ],
      versions: {}, llmEnabled: false, conditionsInScope: ['diabetes', 'hypertension', 'malaria', 'tuberculosis'],
    }),
    runAnalysis: (...args: unknown[]) => runAnalysis(...args),
  },
}));

vi.mock('@/features/demoCases', async () => {
  const actual = await vi.importActual<typeof import('@/features/demoCases')>('@/features/demoCases');
  return {
    ...actual,
    fetchDemoCases: vi.fn(),
    // Skip real file fetches - the booleans/lab/clinical payload is what this test checks.
    loadDemoCaseFiles: vi.fn().mockResolvedValue({}),
  };
});

import { fetchDemoCases } from '@/features/demoCases';

function renderPage() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/analysis/new']}>
        <NewAnalysis />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('NewAnalysis demo-case round-trip', () => {
  beforeEach(() => {
    runAnalysis.mockReset();
    runAnalysis.mockResolvedValue({ id: 'AN-1' } as Partial<Analysis>);
    (fetchDemoCases as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(demoCases);
  });
  afterEach(() => cleanup());

  for (const demoCase of demoCases) {
    it(`submits "${demoCase.id}" with clinical/lab values exactly matching demo_cases.json`, async () => {
      renderPage();

      const card = await screen.findByText(demoCase.title);
      fireEvent.click(card);

      // Wait for the demo case's values to be loaded into the form (createPatient + reset()).
      await waitFor(() => expect(screen.getByText(demoCase.note)).toBeTruthy());

      fireEvent.click(screen.getByText('Next'));
      await screen.findByText('Run Analysis');
      fireEvent.click(screen.getByText('Run Analysis'));

      await waitFor(() => expect(runAnalysis).toHaveBeenCalledTimes(1));
      const sentInput = runAnalysis.mock.calls[0][0];

      if (demoCase.clinical) {
        for (const [key, value] of Object.entries(demoCase.clinical)) {
          expect(sentInput.clinical?.[key]).toBe(value);
        }
      }
      if (demoCase.lab) {
        for (const [key, value] of Object.entries(demoCase.lab)) {
          expect(sentInput.lab?.[key]).toBe(value);
        }
      }
    });
  }
});
