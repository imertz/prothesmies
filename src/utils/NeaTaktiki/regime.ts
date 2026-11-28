import { Options } from './Types/interfaces';
import { reverseDate } from '../Various/reverseDate';

const N5221_EFFECTIVE_DATE = '2026-01-01';

export const isPostN5221 = (start: string): boolean =>
  new Date(start).getTime() >= new Date(N5221_EFFECTIVE_DATE).getTime();

// Κλήση μετά από παραπεμπτική απόφαση που κατατίθεται από 1/1/2026. Το άρθρο
// 126 § 6 Ν. 5221/2025 (όπως ισχύει μετά το άρθρο 44 Ν. 5282/2026) υπάγει στις
// νέες διατάξεις μόνο τις κλήσεις μετά από ματαίωση ή απαράδεκτη συζήτηση, και
// το αν η κλήση μετά από παραπομπή ακολουθεί το προϊσχύσαν δίκαιο ή τις νέες
// διατάξεις αμφισβητείται. Για κάθε προθεσμία υπολογίζεται η συντομότερη.
export const isDisputedKlisiParapompis = (
  start: string,
  options: Options
): boolean => options.klisiParapompis === true && isPostN5221(start);

// Αν οι προθεσμίες των άρθρων 237 και 238 που μετρούν από την κατάθεση
// ακολουθούν τον Ν. 5221/2025. Για την αμφισβητούμενη κλήση μετά από παραπομπή
// οι προϊσχύσασες διατάξεις δίνουν τις συντομότερες προθεσμίες. Η επίδοση
// μένει στις 30 ημέρες του νέου άρθρου 215 § 2, που δεν είναι ποτέ μεγαλύτερη.
export const followsN5221 = (start: string, options: Options): boolean =>
  isPostN5221(start) && options.klisiParapompis !== true;

// Αν οι προθεσμίες των προτάσεων αρχίζουν από την κατάθεση της κλήσης (και όχι
// από τη λήξη της προθεσμίας επίδοσης της αγωγής ή της κλήσης).
export const countsFromKlisiFiling = (
  start: string,
  options: Options
): boolean => {
  if (options.klisiParapompis === true) return true;
  return options.klisi === true && !isPostN5221(start);
};

type DeadlineDetails = {
  nomothesia: string[];
  ypologismos: string[];
  imeres: string[];
};

// Ποιος υποστηρίζει τι: η θεωρία τις νέες διατάξεις, η πρακτική των
// γραμματειών το προϊσχύσαν δίκαιο.
export const KLISI_PARAPOMPIS_VIEWS =
  'Στη θεωρία υποστηρίζεται ότι εφαρμόζονται οι νέες διατάξεις του Ν. 5221/2025 (Γ. Λαζαρίδης, Η νέα δομή της πολιτικής δίκης, 2026, § 13), ενώ στην πράξη γραμματείες δικαστηρίων υπολογίζουν κατά το προϊσχύσαν δίκαιο';

const DISPUTE = `ο νόμος δεν ρυθμίζει ρητά την κλήση μετά από παραπεμπτική απόφαση (άρθρο 126 § 6 του Ν. 5221/2025, όπως τροποποιήθηκε με το άρθρο 44 του Ν. 5282/2026). ${KLISI_PARAPOMPIS_VIEWS}`;

// Σημειώνει στις λεπτομέρειες κάθε προθεσμίας της αμφισβητούμενης κλήσης ποιο
// καθεστώς εμφανίζεται και ποια είναι η ημερομηνία κατά το άλλο.
// neo: οι προθεσμίες της ίδιας κλήσης κατά τις νέες διατάξεις.
export const addKlisiParapompisNotes = (
  prothesmies: Record<string, unknown>,
  neo: Record<string, unknown>
): void => {
  const details = (key: string) =>
    prothesmies[`${key}Details`] as DeadlineDetails | undefined;

  // Η προσθήκη αντικρούει τις προτάσεις του αντιδίκου, που κατά τις νέες
  // διατάξεις μπορούν να κατατεθούν και μετά την προθεσμία που εμφανίζεται.
  // Μπαίνει πρώτη, ώστε να ακολουθεί την ημερομηνία των νέων διατάξεων.
  const neoProtaseis = neo.protaseis;
  if (
    typeof neoProtaseis === 'string' &&
    typeof prothesmies.prosthiki === 'string' &&
    neoProtaseis > prothesmies.prosthiki
  ) {
    details('prosthiki')?.ypologismos.unshift(
      `Προσοχή: αν εφαρμόζονται οι νέες διατάξεις, ο αντίδικος μπορεί να καταθέσει προτάσεις και μετά την προθεσμία που εμφανίζεται εδώ, έως την ${reverseDate(
        neoProtaseis
      )}.`
    );
  }

  // Οι προτάσεις εξηγούνται αναλυτικά στο getProtaseisDetails.
  for (const key of ['paremvasi', 'paremvasiProsek', 'prosthiki']) {
    const text = details(key);
    if (!text) continue;
    text.nomothesia.unshift(
      `Κλήση μετά από παραπεμπτική απόφαση: εμφανίζεται η συντομότερη προθεσμία, επειδή ${DISPUTE}.`
    );
    const alternative = neo[key];
    if (typeof alternative === 'string' && alternative !== prothesmies[key]) {
      text.ypologismos.unshift(
        `Κατά τις νέες διατάξεις του Ν. 5221/2025 η προθεσμία λήγει την ${reverseDate(
          alternative
        )}.`
      );
    }
  }
  for (const key of ['opsigeneis', 'opsigeneisAntikrousi']) {
    details(key)?.nomothesia.unshift(
      `Προθεσμία του προϊσχύσαντος δικαίου: εμφανίζεται επειδή ${DISPUTE}.`
    );
  }
  details('antikrousiArt269')?.nomothesia.unshift(
    `Προθεσμία των νέων διατάξεων: εμφανίζεται μαζί με τις προθεσμίες του προϊσχύσαντος δικαίου, επειδή ${DISPUTE}.`
  );
  (prothesmies.dikasimosCalculationDetails as
    | DeadlineDetails
    | undefined)?.ypologismos.unshift(
    `Το διάστημα ισχύει μόνο αν εφαρμόζονται οι νέες διατάξεις: ${DISPUTE}.`
  );
};
