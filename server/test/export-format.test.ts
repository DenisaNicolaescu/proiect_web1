// Bucata 7: the formats inside the export (D-025, D-040), without the database.
import { describe, expect, test } from 'vitest';
import { bucharestIso, COLUMNS, toCsv, toGeoJson, type ExportRow } from '../src/export/format.js';

const ROW: ExportRow = {
  id: 9, titlu: 'Groapă în carosabil', categorie: 'Străzi și iluminat', subcategorie: 'Groapă', strada: 'Strada Lisabona',
  reper: 'intersecția cu Strada Orhideelor', lat: 45.81628, lon: 24.13156, status: 'În lucru',
  data_raportarii: '2026-11-15T12:32:00+02:00', termen: '2026-11-20', data_rezolvarii: null, persoane_afectate: 3, unita_cu: null,
};
const HEADER = 'id,titlu,categorie,subcategorie,strada,reper,lat,lon,status,data_raportarii,termen,data_rezolvarii,persoane_afectate,unita_cu';

describe('bucharestIso (D-040 (4))', () => {
  test('the Bucharest time with its offset: +02:00 in winter, +03:00 in summer', () => {
    expect(bucharestIso(new Date('2026-11-15T10:32:00Z'))).toBe('2026-11-15T12:32:00+02:00');
    expect(bucharestIso(new Date('2026-07-01T08:00:00Z'))).toBe('2026-07-01T11:00:00+03:00');
  });

  test('past midnight in Bucharest, and the hour the clocks go forward', () => {
    expect(bucharestIso(new Date('2026-11-17T22:30:00Z'))).toBe('2026-11-18T00:30:00+02:00');
    expect(bucharestIso(new Date('2026-03-29T00:59:59Z'))).toBe('2026-03-29T02:59:59+02:00');
    expect(bucharestIso(new Date('2026-03-29T01:00:00Z'))).toBe('2026-03-29T04:00:00+03:00');
  });
});

describe('toCsv (D-025, D-040 (7))', () => {
  test('a BOM, the 14 columns of D-025 in order, "," and CRLF (RFC 4180)', () => {
    expect(COLUMNS.join(',')).toBe(HEADER);
    expect(toCsv([ROW])).toBe('﻿' + HEADER + '\r\n' +
      '9,Groapă în carosabil,Străzi și iluminat,Groapă,Strada Lisabona,intersecția cu Strada Orhideelor,45.81628,24.13156,În lucru,' +
      '2026-11-15T12:32:00+02:00,2026-11-20,,3,\r\n');
  });

  test('no rows: the BOM and the header only', () => {
    expect(toCsv([])).toBe('﻿' + HEADER + '\r\n');
  });

  test('a field with ",", a quote or a line break is quoted, its quotes doubled (RFC 4180)', () => {
    const line = (r: Partial<ExportRow>) => toCsv([{ ...ROW, ...r }]).split('\r\n')[1]!;
    expect(line({ categorie: 'Trafic auto, semne de circulație și parcări' })).toContain(',"Trafic auto, semne de circulație și parcări",');
    expect(line({ titlu: 'Groapa "mare"' })).toContain(',"Groapa ""mare""",');
    expect(toCsv([{ ...ROW, reper: 'rândul unu\nrândul doi' }])).toContain(',"rândul unu\nrândul doi",');
    expect(toCsv([{ ...ROW, reper: 'cu\rCR' }])).toContain(',"cu\rCR",');
    expect(line({ titlu: 'Groapă; adâncă' })).toContain(',Groapă; adâncă,');
  });

  test('a field that starts with =, +, - or @ gets a leading apostrophe, so Excel never runs it', () => {
    const line = (titlu: string) => toCsv([{ ...ROW, titlu }]).split('\r\n')[1]!.split(',')[1];
    expect(line('=1+1 groapă')).toBe("'=1+1 groapă");
    expect(line('+40 de gropi')).toBe("'+40 de gropi");
    expect(line('-gropi mari')).toBe("'-gropi mari");
    expect(line('@stâlp căzut')).toBe("'@stâlp căzut");
    expect(line('Groapă = mare')).toBe('Groapă = mare');
    expect(toCsv([{ ...ROW, titlu: '=HYPERLINK("http://x","y")' }])).toContain(',"\'=HYPERLINK(""http://x"",""y"")",');
  });

  test('a field that starts with a tab or a CR gets a leading apostrophe too (OWASP)', () => {
    expect(toCsv([{ ...ROW, titlu: '\t=1+1 groapă' }])).toContain(",'\t=1+1 groapă,");
    expect(toCsv([{ ...ROW, reper: '\r=HYPERLINK("http://x")' }])).toContain(',"\'\r=HYPERLINK(""http://x"")",');
  });

  test('an empty value is an empty field', () => {
    expect(toCsv([{ ...ROW, reper: null, data_rezolvarii: null, unita_cu: null }]).split('\r\n')[1])
      .toBe('9,Groapă în carosabil,Străzi și iluminat,Groapă,Strada Lisabona,,45.81628,24.13156,În lucru,2026-11-15T12:32:00+02:00,2026-11-20,,3,');
  });
});

describe('toGeoJson (D-025, D-040 (8))', () => {
  test('a FeatureCollection of Points [lon, lat]; the other fields are the properties, in order, null when empty', () => {
    const fc = toGeoJson([ROW]);
    expect(fc).toEqual({ type: 'FeatureCollection', features: [{
      type: 'Feature', geometry: { type: 'Point', coordinates: [24.13156, 45.81628] },
      properties: { id: 9, titlu: 'Groapă în carosabil', categorie: 'Străzi și iluminat', subcategorie: 'Groapă', strada: 'Strada Lisabona',
        reper: 'intersecția cu Strada Orhideelor', status: 'În lucru', data_raportarii: '2026-11-15T12:32:00+02:00', termen: '2026-11-20',
        data_rezolvarii: null, persoane_afectate: 3, unita_cu: null },
    }] });
    expect(Object.keys(fc.features[0]!.properties)).toEqual(COLUMNS.filter(c => c !== 'lat' && c !== 'lon'));
  });

  test('the GeoJSON keeps the text as it is: no apostrophe', () => {
    expect(toGeoJson([{ ...ROW, titlu: '=1+1 groapă' }]).features[0]!.properties.titlu).toBe('=1+1 groapă');
  });
});
