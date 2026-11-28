import { describe, expect, it } from 'vitest';
import { prothesmiesNeasTaktikis } from '../src/utils/NeaTaktiki/prothesmiesNeasTaktikis';

const addDaysIso = (date: string, days: number): string => {
  const dt = new Date(`${date}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
};

describe('Υπολογισμός Προθεσμιών Νέας Τακτικής', () => {
  it('returns post-2026 domestic dikasimos cap fields from Article 215', () => {
    const result = prothesmiesNeasTaktikis('2026-02-01', {
      topiki: 'Αθηνών',
      exoterikou: false,
    });

    expect(result.dikasimosEarliest).toBeDefined();
    expect(result.dikasimosLatest).toBeDefined();
    expect(result.dikasimosCalculated).toBe(result.dikasimosEarliest);
    expect(
      new Date(result.dikasimosLatest as string).getTime()
    ).toBeGreaterThan(new Date(result.dikasimosEarliest as string).getTime());
    expect(result.dikasimosCalculationDetails?.nomothesia[0]).toContain(
      'διακόσιες (200) ημέρες'
    );
    expect(result.dikasimosCalculationDetails?.nomothesia[0]).toContain(
      'διακόσιες δέκα (210) ημέρες'
    );
  });

  it('applies 1/7-15/9 suspension adjustment to domestic dikasimos cap', () => {
    const filingDate = '2026-01-10';
    const result = prothesmiesNeasTaktikis(filingDate, {
      topiki: 'Αθηνών',
      exoterikou: false,
    });
    const raw210Days = addDaysIso(filingDate, 210);
    const raw200Days = addDaysIso(filingDate, 200);

    expect(result.dikasimosEarliest).toBeDefined();
    expect(result.dikasimosLatest).toBeDefined();
    expect((result.dikasimosEarliest as string) > raw200Days).toBe(true);
    expect((result.dikasimosLatest as string) > raw210Days).toBe(true);
    expect(result.dikasimosCalculationDetails?.ypologismos[0]).toContain(
      '1 Ιουλίου έως 15 Σεπτεμβρίου'
    );
  });

  it('returns post-2026 foreign dikasimos earliest/latest bounds', () => {
    const result = prothesmiesNeasTaktikis('2026-02-01', {
      topiki: 'Αθηνών',
      exoterikou: true,
    });

    expect(result.dikasimosEarliest).toBeDefined();
    expect(result.dikasimosLatest).toBeDefined();
    expect(result.dikasimosCalculated).toBe(result.dikasimosEarliest);
    expect(
      new Date(result.dikasimosLatest as string).getTime()
    ).toBeGreaterThan(new Date(result.dikasimosEarliest as string).getTime());
  });

  it('preserves user-provided dikasimos while still returning calculated bounds', () => {
    const result = prothesmiesNeasTaktikis('2026-02-01', {
      topiki: 'Αθηνών',
      exoterikou: false,
      dikasimos: '2026-12-15',
    });

    expect(result.dikasimos).toBe('2026-12-15');
    expect(result.dikasimosCalculated).toBe('2026-12-15');
    expect(result.dikasimosLatest).toBeDefined();
  });

  it('does not return new dikasimos calculation fields before 2026', () => {
    const result = prothesmiesNeasTaktikis('2025-12-31', {
      topiki: 'Αθηνών',
      exoterikou: false,
    });

    expect(result.dikasimosCalculated).toBeUndefined();
    expect(result.dikasimosEarliest).toBeUndefined();
    expect(result.dikasimosLatest).toBeUndefined();
    expect(result.dikasimosCalculationDetails).toBeUndefined();
  });

  it('uses fixed 30-day service window after 2026, even for foreign residence', () => {
    const local = prothesmiesNeasTaktikis('2026-01-08', {
      topiki: 'Αθηνών',
      exoterikou: false,
    });
    const foreign = prothesmiesNeasTaktikis('2026-01-08', {
      topiki: 'Αθηνών',
      exoterikou: true,
    });

    expect(foreign.epidosi).toBe(local.epidosi);
    expect(foreign.epidosiDetails?.imeres).toEqual([
      '30 ημέρες από την κατάθεση της αγωγής.',
    ]);
    expect(foreign.epidosiDetails?.nomothesia[0]).toContain(
      'μέσα στην ίδια προθεσμία'
    );
    expect(foreign.epidosiDetails?.nomothesia[0]).not.toContain(
      'εξήντα (60) ημερών'
    );
  });

  it('keeps 60-day extension for foreign residence before 2026', () => {
    const local = prothesmiesNeasTaktikis('2025-12-01', {
      topiki: 'Αθηνών',
      exoterikou: false,
    });
    const foreign = prothesmiesNeasTaktikis('2025-12-01', {
      topiki: 'Αθηνών',
      exoterikou: true,
    });

    expect(foreign.epidosi).not.toBe(local.epidosi);
    expect(foreign.epidosiDetails?.imeres).toEqual([
      '60 ημέρες από την κατάθεση της αγωγής.',
    ]);
  });

  it('still applies post-2026 foreign extensions to dependent deadlines', () => {
    const local = prothesmiesNeasTaktikis('2026-01-08', {
      topiki: 'Αθηνών',
      exoterikou: false,
    });
    const foreign = prothesmiesNeasTaktikis('2026-01-08', {
      topiki: 'Αθηνών',
      exoterikou: true,
    });

    expect(new Date(foreign.paremvasi).getTime()).toBeGreaterThan(
      new Date(local.paremvasi).getTime()
    );
    expect(new Date(foreign.paremvasiProsek).getTime()).toBeGreaterThan(
      new Date(local.paremvasiProsek).getTime()
    );
    expect(new Date(foreign.protaseis).getTime()).toBeGreaterThan(
      new Date(local.protaseis).getTime()
    );
    expect(foreign.paremvasiDetails?.imeres).toEqual([
      '70 ημέρες από το πέρας της προθεσμίας επίδοσης.',
    ]);
    expect(foreign.paremvasiProsekDetails?.imeres).toEqual([
      '100 ημέρες από το πέρας της προθεσμίας επίδοσης.',
    ]);
    expect(foreign.protaseisDetails?.imeres).toEqual([
      'Eντός 120 ημερών από το τέλος της προθεσμίας για επίδοση της αγωγής.',
    ]);
  });

  it('uses klisi service deadline as anchor for protaseis after 2026', () => {
    const agogiFlow = prothesmiesNeasTaktikis('2026-01-08', {
      topiki: 'Αθηνών',
      klisi: false,
      exoterikou: false,
    });
    const klisiFlow = prothesmiesNeasTaktikis('2026-01-08', {
      topiki: 'Αθηνών',
      klisi: true,
      exoterikou: false,
    });

    expect(klisiFlow.protaseis).toBe(agogiFlow.protaseis);
    expect(klisiFlow.protaseisDetails?.imeres).toEqual([
      'Eντός 90 ημερών από το τέλος της προθεσμίας για επίδοση της κλήσης.',
    ]);
    expect(klisiFlow.protaseisDetails?.nomothesia[0]).toContain('Αρθ. 237 § 1');
    expect(klisiFlow.protaseisDetails?.nomothesia[0]).not.toContain(
      'Αρθ. 237 § 3'
    );
    expect(klisiFlow.protaseisDetails?.nomothesia[0]).toContain(
      'προθεσμίας επίδοσης της αγωγής ή της κλήσης'
    );
  });

  it('uses 120 days for protaseis on klisi with foreign residence after 2026', () => {
    const klisiFlowForeign = prothesmiesNeasTaktikis('2026-01-08', {
      topiki: 'Αθηνών',
      klisi: true,
      exoterikou: true,
    });

    expect(klisiFlowForeign.protaseisDetails?.imeres).toEqual([
      'Eντός 120 ημερών από το τέλος της προθεσμίας για επίδοση της κλήσης.',
    ]);
  });

  it('counts protaseis from the filing of a klisi after referral, also after 2026', () => {
    const klisiFlow = prothesmiesNeasTaktikis('2026-08-03', {
      topiki: 'Αθηνών',
      klisi: true,
    });
    const parapompi = prothesmiesNeasTaktikis('2026-08-03', {
      topiki: 'Αθηνών',
      klisi: true,
      klisiParapompis: true,
    });

    // Αύγουστος εκτός: 90 ημέρες από 1/9 λήγουν Κυριακή 29/11, άρα Δευτέρα 30/11.
    expect(klisiFlow.protaseis).toBe('2026-12-29');
    expect(parapompi.protaseis).toBe('2026-11-30');
    expect(parapompi.prosthiki).toBe('2026-12-15');
    expect(parapompi.protaseisDetails?.imeres).toEqual([
      'Eντός 90 ημερών από την κατάθεση της κλήσης.',
    ]);
    expect(parapompi.protaseisDetails?.nomothesia[0]).toContain(
      'εμφανίζεται η συντομότερη προθεσμία'
    );
    expect(parapompi.protaseisDetails?.nomothesia[0]).toContain(
      'Γ. Λαζαρίδης, Η νέα δομή της πολιτικής δίκης, 2026, § 13'
    );
    expect(parapompi.protaseisDetails?.nomothesia[1]).toContain('237 § 3');
    expect(parapompi.prosthikiDetails?.ypologismos[1]).toBe(
      'Προσοχή: αν εφαρμόζονται οι νέες διατάξεις, ο αντίδικος μπορεί να καταθέσει προτάσεις και μετά την προθεσμία που εμφανίζεται εδώ, έως την 29-12-2026.'
    );
    expect(parapompi.protaseisDetails?.ypologismos).toContain(
      'Κατά το νέο άρθρο 237 § 1 ΚΠολΔ (από τη λήξη της προθεσμίας επίδοσης της κλήσης) η προθεσμία λήγει την 29-12-2026.'
    );
  });

  it('gives a klisi after referral the earlier date of the two regimes for every deadline', () => {
    const options = { topiki: 'Αθηνών', dikasimos: '2027-04-08' } as const;
    const neo = prothesmiesNeasTaktikis('2026-08-03', { ...options, klisi: true });
    const parapompi = prothesmiesNeasTaktikis('2026-08-03', {
      ...options,
      klisiParapompis: true,
    });

    // Προϊσχύσαν άρθρο 238: 60 και 90 ημέρες από την κατάθεση, αντί για 40 και
    // 70 από τη λήξη της προθεσμίας επίδοσης.
    expect(neo.paremvasi).toBe('2026-11-09');
    expect(parapompi.paremvasi).toBe('2026-10-30');
    expect(neo.paremvasiProsek).toBe('2026-12-09');
    expect(parapompi.paremvasiProsek).toBe('2026-11-30');
    expect(parapompi.paremvasiDetails?.nomothesia[0]).toContain(
      'εμφανίζεται η συντομότερη προθεσμία'
    );
    expect(parapompi.paremvasiDetails?.ypologismos[0]).toBe(
      'Κατά τις νέες διατάξεις του Ν. 5221/2025 η προθεσμία λήγει την 09-11-2026.'
    );
    expect(parapompi.prosthikiDetails?.ypologismos[0]).toBe(
      'Κατά τις νέες διατάξεις του Ν. 5221/2025 η προθεσμία λήγει την 13-01-2027.'
    );

    // Οι προθεσμίες από τη δικάσιμο εμφανίζονται και των δύο καθεστώτων.
    expect(neo.opsigeneis).toBeUndefined();
    expect(parapompi.opsigeneis).toBe('2027-03-19');
    expect(parapompi.opsigeneisAntikrousi).toBe('2027-03-29');
    expect(parapompi.antikrousiArt269).toBe(neo.antikrousiArt269);
    expect(parapompi.opsigeneisDetails?.nomothesia[0]).toContain(
      'Προθεσμία του προϊσχύσαντος δικαίου'
    );
    expect(parapompi.antikrousiArt269Details?.nomothesia[0]).toContain(
      'Προθεσμία των νέων διατάξεων'
    );

    // Η επίδοση μένει στις 30 ημέρες, και το διάστημα δικασίμου σημειώνεται.
    expect(parapompi.epidosi).toBe(neo.epidosi);
    expect(parapompi.dikasimosEarliest).toBe(neo.dikasimosEarliest);
    expect(parapompi.dikasimosCalculationDetails?.ypologismos[0]).toContain(
      'ισχύει μόνο αν εφαρμόζονται οι νέες διατάξεις'
    );
    // Οι λεπτομέρειες της κλήσης κατά τις νέες διατάξεις δεν σημειώνονται.
    expect(neo.paremvasiDetails?.nomothesia[0]).toContain('Αρθ. 238 § 1');
  });

  it('never gives a klisi after referral a later date than the new provisions, also abroad', () => {
    for (const exoterikou of [false, true]) {
      for (const katathesi of ['2026-01-12', '2026-03-02', '2026-06-22', '2026-08-03', '2026-11-20']) {
        const options = { topiki: 'Αθηνών', exoterikou } as const;
        const neo = prothesmiesNeasTaktikis(katathesi, { ...options, klisi: true });
        const parapompi = prothesmiesNeasTaktikis(katathesi, {
          ...options,
          klisiParapompis: true,
        });
        for (const key of ['epidosi', 'paremvasi', 'paremvasiProsek', 'protaseis', 'prosthiki'] as const) {
          expect(parapompi[key] <= neo[key], `${key} ${katathesi} ${exoterikou}`).toBe(true);
        }
      }
    }
  });

  it('treats klisiParapompis as a klisi even when klisi is not set', () => {
    const implied = prothesmiesNeasTaktikis('2026-08-03', {
      topiki: 'Αθηνών',
      klisiParapompis: true,
    });
    const contradicted = prothesmiesNeasTaktikis('2026-08-03', {
      topiki: 'Αθηνών',
      klisi: false,
      klisiParapompis: true,
    });

    expect(implied.protaseis).toBe('2026-11-30');
    expect(contradicted.protaseis).toBe('2026-11-30');
  });

  it('uses 120 days from the filing of a klisi after referral with foreign residence', () => {
    const domestic = prothesmiesNeasTaktikis('2026-03-02', {
      topiki: 'Αθηνών',
      klisiParapompis: true,
    });
    const foreign = prothesmiesNeasTaktikis('2026-03-02', {
      topiki: 'Αθηνών',
      klisiParapompis: true,
      exoterikou: true,
    });

    expect(foreign.protaseisDetails?.imeres).toEqual([
      'Eντός 120 ημερών από την κατάθεση της κλήσης.',
    ]);
    expect(foreign.protaseis > domestic.protaseis).toBe(true);
  });

  it('leaves a klisi after referral filed before 2026 on the previous rule', () => {
    const klisiFlow = prothesmiesNeasTaktikis('2025-03-03', {
      topiki: 'Αθηνών',
      klisi: true,
    });
    const parapompi = prothesmiesNeasTaktikis('2025-03-03', {
      topiki: 'Αθηνών',
      klisiParapompis: true,
    });

    expect(parapompi.protaseis).toBe(klisiFlow.protaseis);
    expect(parapompi.protaseisDetails).toEqual(klisiFlow.protaseisDetails);
  });
});
