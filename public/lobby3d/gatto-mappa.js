// Mappa delle altezze del club per Birzebugia (docs/gatto.md, «Rifare la mappa»), misurata sulla Lobby vera.
// Celle di 10 cm da x -19 a 19 (380 colonne) e da z -16 a 20,6 (366 righe), riga dopo riga. Un byte per cella:
// 255 = non ci si sta (muro, oggetto alto, fuori dalle sale, Zona, Lunapark, sala segreta), altrimenti altezza della
// superficie in cm + 100 (pavimento = 100, rampa del cinema da 40 a 100, sedie, poltrone, tavoli, flipper…).
// Misurata con la tenda del cinema aperta; i buchi di una cella tra due pavimenti uguali (attacchi tra i pavimenti
// delle sale) sono riempiti. Compressa con gzip e scritta in base64.
export const GRID = { x0: -19, z0: -16, cell: 0.1, cols: 380, rows: 366 };
export const MAPPA =
  'H4sIAAAAAAAACu2d+XMTR77A/53scpODG5JwQxLuXNww4gdCtMmmChtl85aqgEJe1RKsBdmxjDZgTBwDi7HlS45l8rh8QcKVZLNJbe2+7MsSnITKP/B9NdMz6plWzyXN9Fey+lOuGfXo2/1Vf6bdM5JGEgASionLcOLEiRM9hP7+O3f6+7OkoG6Hy4WBvT3aoldf2wb29ekBJLC3IFBRFCwDeATivsfNPdk5BuqekO6t7j8zu7egmfosxMCqd68odXV1dTxT6nZeYK/XQPcWq969Cs9UYVTwgdgmxCPUfV+vQyC2CfEIdS/HvQXpHg+uLBSwTYgH2zgF24R4sI1TsE2IB9s4BduEeLCNU7BNiAfbOAXbhHiwjVOwTYgH2zgF24R4sI1TsE2IB9s4BduEeLCNU7BNiAfbOAXbhHiwjVOwTYgH2zgF24R4sI1TsE2IB9s4BduEeLCNU7BNiAfbOAXbhHiwjVOwTYgH2zgF24R4sI1TsE2Ih2chw2CrK9DAMHtZnhQ6kNeIiEK6x0O6x6NkpX060r1vzL0v6rJ6q3tP19/3yuvvNcy9v+zsnvO5E757fqBji9I98wkdsuot/ISOb/dai0aM/LyVjhz3eAia7/tcWqx69wSe+8IoeZ5TOiW7DywQ24R4pHs8pHs8uLJQwDYhHmzjFGwT4sE2TsE2IR5s4xRsE+LBNk7BNiEebOMUbBPiwTZOwTYhHmzjFGwT4sE2TsE2IR5s4xRsE+LBNk7BNiEebOMUbBPiwTZOwTYhHmzjFGwT4sE2TsE2IR5s4xRsE+LBNk7BNiEebOMUbBPiwTZOwTYhHmzjFGwT4sE2TsE2IR5s4xRsE+IpdCCvERGFdI+HdI+HdI+Htf91pl9poBcXu/ycg+dAMwWBVe7eev19NpvNGk6dPkbVl81m+90CyUdYALSV/LwVwdz7y87ubT5O0ucl0PLDKJwfBJLupXuhBDDn9HsIlHMOB6UA3pGxMEqe55SOdI+HdI+HdI+HdI8HVxYK2CbEg22cgm1CPNjGKdgmxINtnIJtQjzYxinYJsSDbZyCbUI82MYp2CbEg22cgm1CPNjGKdgmxINtnIJtQjzYxinYJsSDbZyCbUI82MYp2CbEg22cgm1CPNjGKdgmxINtnIJtQjzYxinYJiqHPbZgP7JqoErNRzSMFRJV7T6C6r4KphzuwagMjlETab4P5EyB3Sfs3ewGm8TnbAniUdoQlASPqWi68nKPAvextLTYhdvf41oLHumAntj/gy2kWPfJpPL3IPIXi5af576lxU6j/T3utcrI/b+T38C3QaQvEj1/pbt3O6bwNv7rnw//9wu4F0T+ojDyV/qcAwAPHo7/NP7wwQ+G2h9+fDg+Pv7wP3n3/9HKP+YDlOQ4wFfJIPIXh55f3LFHxLgv3MAr/6g8evTwVhDpi8PIL859wXmOuVQsYzfH8twcG1MUU0FFGbNi9HcI+WRHyy/QvRUIRP4wDOeB4WFFMRVUFHNBDUDrLwd091nxacVmtAfR/c8/q3/SPUZi6V66R0O6x0Mea0Vyg1IO7gVnl+4De15bRFrpXnPvLXOgj0+6d5tz2s1cspQCSFtiEyVQZu65x9p2e0pOiO0eAPDd03PMlpYz1jtDcD+kUgbuAWAYysf9mZYzzEv/YbgfVd3/Q7pn3bNvu8hxHyrmOeeMkDlnrCzGfXnM92KPtWTcS/eKr3PMoOb70fJw/+jRo+Lcdzvi52E4pg3CfbO1SNzjz/c3xsfHi3TfAybXly6ZCtDj271t5tLdFxy/y2bcw3iRc053d4ctfsd9qHNOC3veWj7ui53vg3cf0rG2cNyXzbE2jHHvd85xeO8kjPm+TNxDWYz7kN0zlIv7Eo61Fe4e/zwHAnbf0yPde0KV/tNPP+G79/p+7SU/zXpJG2R7/ijp9XtB55j+yBl4TFt6xmIpG/f+H7oNOX0vOrrX+yndB+z+4sULFy5cdHI/eqss3FupePe93d059SWNbHd3zvaroaV7JrH/B2tD7oKG07iHieA+0NfSAoK4d5zvb04E92JeQ/ZDrzbnZMmcYxcU6JxjfLVAqe2gv3cSQFMe5pzA3EcYSmkL0f1eFQjgM2ce3Ad0jsmaL81+5btX55ye7mx31mnOMaUtvr8886XYr3z3Hsd9Pm2x/bUzX7x96d4jTuqLlF/x7nt6enLkqVV3rrvXS96i0jirL1p+UdVKJshx7+O1tCIvKXdTX6z8omqVjNs5ZjbbpwP6Opu1eb05/AuM3dWXfrYvEDdfnRwEfzYrjxf1lSTfmHO+sLm/jNx7U19B8t3me577PsGPUUe6R3PvVX3lyHdxD1z3baIfpSLdY7r3rr5i5FfMnDMh3RM+t7m/XNz7UV8p8ivl/H5iuidzzpc2k450Hx5u7nsLXxfjbAqfanRfJvhTXyHypXs8pHs8pHs8jHPMr6R74ZTP5WGOSPd4SPd4SPeBJvYXHqp6tPfKKyNvmO4rxUFgaX0mDtE94rVRSGml+4pxH+J7J1XjHij+Kk5M96F0iM8oFO0+vPfKEd2H1CMuls+dwBUNr/2W7kvj/q3/M7n//ns/7kO7Nsqf+x4XfCUW4l7/BiPL5wwr1L3z5wzLz32L/vVRo6W4D+taWL/u7T/a3NFRMe79zfehXQM+wd0bc84omN3DFdW/n+NcKI+yjNxnurVNl7ovBei+MC0A/HTl/n1/7kP5zE/ZuAdI1td3RyKQbEhCyd1ySKuNe9/u8T/rFqL79vpUUyNAezLVlEq2B+3eOudc8T3nlMFnPMMc9w2pVGPy/Ln6VCpVfy5w9+yx1r977M82h+j+rDru6+Fjbdy3Bu3+3q1/m9z/TPT7byZI82XkHhqT9fWnIpF0siGZDqhzlBLPMSnBmS8j95HIySYgq5PBdc9gzDzuS20sqAdWRu7tKKZbLBPgO7tCdN/Z1ZHJdHV1dXV0ZLqCc897blVSgwFSBu4B4Gwk0mX67tfOTATOQjuY3Rf3v9HCfh24dG92D9DwYTLNum+sb6iX7s2E4b63QTu5tLo/mUylUslMye4n1JwT/GvI2Q+bmlJJ6LC4b6pvSjWpLzGU6l5nIhxrQ3jvpCuZSn1Yz7iH+sbGRn3SIfFW17mcP/cT4fsxg0xseANIwil2vj9Vn4TuCMf9p6p1aG1Vq+c+le6LS5wftHAOCs5zInAeIhz3OWhtjURaW8kSch7dj5rfrw2/c94oB/ftbWcjkQ7G/cfn2nnuQbP+cWvrx9oeAM/u5bg3J6ZTjvpCDjPu08n6JO8c86zmntDa2nrWq3vz9Tnw4MGDB0jfB2MG331PfSrVyB5ryTnmJav7XOueSKTF0K3uiJZIZE9rztNzX4t7gAdePyd9XKOkrjo9pFAadk+sC9TPMc9bzzEbmpqaGqznmDnTkKe0tqryfaTV8Tjujx8PTz6+e33cZzLUfYY77qn73ODg4GDOn3vza8i//vrrr97cHz8eonx89/p8H6HyuzIR7nyvHWAjkcHBXDabzeYGB9XSx9oO0ULu6CjKbZ18Nuvr99K99TyHnmV2ai8ltPLPcyID3QNZnYHugYg5Bv5HQ3X/mQbtmXRvTczO3Jn23q5stiuT6bRuJ/GG+sGsicEBi3v13ahrV+4qyp0rV65fuW56ZwoK3HvrdfW4z3Z1dvZmHd1b1Gezgxb3I0NXr14fuaco964OXb16dZj27GaB+2ueHmXVuIeujo72jl4n97mc1b3xug5p8prKjfuKcv/aDfWmzZxj83h4+HcPwGvKNqU/aQHBcZ/t7Mh1tTvOOcywzw980uR1ldEvFeVL7daQD/fQ0tLSwNDS0gK+1du0w1dQTu7bu9zdX7Z3f0v70cKvFeUr8vtdYMlXlHu/z60q1H1Hprejvb2jtyti61490l69nr08MDAwcNl8tNWbHFb5m6J8PUZ+OpKX1tb9mYaGhvp6oktbn7Fx5tgtH+2UkftIV7Y3k+nNZOzdf6rqBsvA/9Tk/ubIyK2RkW8U5W9kL3hxf0ffTsarxZndeHXslnM72uS/T8PhQBA2vGtEMl2ZTBer3vv7VgAwent09O+K8s3IyMidkRHTfG/zniF8dzf5nUKdARBn2roE93btAGSz++CXX+AXp4Nw2PCvz+nstPHqyf3YGMAYfKso346NfT72+Rjt2X3+sRZ+GP/H10lFnysAhkdGRqChAUZGRoYBip1zHNrRhr2je+a9fU/3+K3l99ooL+5v3rwJN+9+pyjf3VRvgvk8h3td2i8/A3ypu29tbYPh4aEhaGuDoaHhYWhrbS3GvWM72oTj5L6FvbDCwz2+a4XhPt+fgtNqm3PMhz88/H58RNHnirY29d62NmNd7Jzj0M6Edf+QoLrXb+azfWlzfg+PbiTJrebm0+wTotPNzXadtce5Hc39Lxqoc46LTsa9YzSJcHA/ZvvcCoR+iQ0Z925PeMN/FBXFBOtOxZF/cmxRLr37oKh/0nv37tm7V+8srtlqo1hJihIprAwQyd8t3YfDvXv3FGUPT+AeRdHGvSQsDM1c93IIe8XkjXcu68Ae3vktd4dYsUuDbUI80j0e0j0e0j0e0j0e0j0e0j0e0j0e7q5s3Xve6A1sE+LZTbGY2O0K918j4l7PLg22CfHsolgMaVsGciq7tCXs2gWWInf3KEyQpThgk4aAbUI8Oym7zKgbnGvu3sXBZfRy0+gE2q2KYKc9kP7i7t27d2/Dnbt3796BdJrcSGrLkfRuXp3dTJBehNtqS1+kHdNVHTsoFhM7duyANPm8Cty5/cVt4v727dt3jOIunsBdTFBav0FaSgMnjQG2CfFsp+wws337dkiTkFPaMp1OnzQVT6Z37uCwkwlKp01FSAMnjYHwrqOzjbLdzLZt2yANx44dO/bRaW2lulfXQIon0zu3c9jJBKXTpPiRtkoDJ40BtgnxbLPHxf0OXp0d7u5t01UdWykWE1u3bjXcn9Ld/4VoJcWTf9nOE7idCdLdnzLcc9IYYJsQzxbKVjNbtmxh3actWtPbtnLYxgSx7jlpDLBNiGczZYuZzZs3Qwo+OHr0Azj5gbpKpVKN6voDUmxMbdvCYRsTlEqRImkpBZw0BtgmxLPZAcudTDDAVl6VrUyQNYFztqrjVYrFxKuubOEJ3OJezy5NUQ+/onmF8qqZV1zh7p7N7vXs0oTbz3LkZYrF0MuucDVvdq9nlwbbhHiKd8/913hVuvfOSxSLoZdc4e6eV9zr2aXBNiGeFykWQ9qWSx0dHR2XXlSXHWqZ3NCL3N3zMhNkFPWW+GkI2CbE86IDNjX09cu8Ki8zQSVnm8hsolhMbNq0CRJX1S9iuEa+mQESCSDFa6T4Ek/gS0xQQq+sFa8mgJPGANuEeDZSNpnZuHEjJK4P3bgxdB3I1zEkEoNq8QbcUFeDiRc3cXiRCUrolUlLCeCkMcA2IZ4NlI1mNmzYAAlLZEIvntCLmzZy2MQEMU0AJ42BgM6WGRvsgQQcOnTo0PET6goSiUSdWgRSrEts4tXZxAQltDbgxHFta8IxXdWxnmIxsX79esN9Ulvl3ZNiXWIjT+BGJiiRIEXDPSeNAbYJ8ayjrDezbt06F/cb1nPY4OKek8YA24R41lLWmVm7di382TTnHLLOOar7dRw2MEG6e33O+TNw0hhgmxDPWnugDt5999134bi6OlR3rO4YLb57rG49r856JuhY3SFahDrHdFXHGorFxJo1a+CIOfDIkSPvmYrvHVnHE7iOCTpibQM4aQxC72rZ8QJljZkXXFm7hsNa93p2abBNiOd5isXQ865wNa91r2eXBtuEeIp3z/3XWCPde+c5isXQc65wd88L7vXs0mCbEM9qisXQale4u+d593p2aYp6+BXNaieaz6isJsvVq1dbilzNzzNBlmKzY7JSelGZrKKsNqNtOaUZA00crFpFbqzSi9x/jeeYIL0I2l48ZZOGEG4/y5GVlFVmVq5cCfGevr6+vl5Ql30Qj+s39OLqVRxWM0FGsVdd9sSBk8YA24R4VlBWmlmxYgXE+/r7P+3Pgrrsh3i8k9zQlp3xVSs5rGKC4nrlbH9/f39fHDhpDLBNiGeFPRC3RMb14vt6cRWvziomiGnCMV3VsZxiMbF8+XLd/RHiMR6PH9ZukOLh+EqewJVMkC7/ffLSQhw4aQwQOo/MMspyM8uWLYM41NbW1h75b22lulfXQIqH4yuWc1jBBMXjpHhEW8WBk8YAUQISSynLzCxdurTQ/YG81gOH4yuWcVjBBLHuOWkMkEUgsNQew/372uo9Y9y/rw/p5bw6y5mg+HukaHJvm67qWEKxmFiyZAkchtramtr33ofamtraw4cPH1aLea3LeAKXMUGH46RIdkEcOGkMsE2IZzFliZnFixfDQYC33lKD3nrrLTh48OAftRuk+MeDS5dwWMoEHTyoF7WWDgInjQG2CfE8S1lsRt1gvvNZJhhg6WIOS5kgsLbBTWMKri6eLZolnjd6A9uEeJ6hWEw848pinsDF7vXs0mCbEM/TFIuhp13h7p5n3evZpcE2IZ5FFIuhRa5wNT/rXs8uDbYJ8RTvnvuv8Yx0752FFIshbcuHjSpAlgsXkhsL9SJ39zzNBOlFsvzQJg0B24R4FlAWmlmwYAHUmgNra2r3m4r7axct5LCICaqxtgGcNAahd7XsWGAPxM5fvHjx4gX4q7qCWAzU9V9/rxXPxhbx6ixigvQiXFBX52OO6aqO+RSLifnz50Os7dwnn5w7D+fbPmk7r7o/p9545/y5T9rOQWwhT+BCJiimVz6vttQWA04aA4TOIzOPMt/MvHnzIEZC3tGWsVjsgKl4ILZgPocFTFAsZipCDDhpDILsVWUwlzLPzNy5cyGm/dDjH/5LW6nu1TWQ4oHY/Hkc5jNBsRgp/kFbxYCTxgDbhHjm2lPo/vW81tcPxObz6sxngjjubdNVHXMoFhNz5swx3L+jrd6OvU2GNCkeeHseT+A8Jij2Nika7jlpDLBNiGc2ZY6Z2bNnW93n5xxda2zuHA5zmSB93Ofdc9IYYJsQzyzKbDOzZs2CGnht7969oC1fq9lfs1+9sRfUxWv7a+bO5jCXCdpfo1UG0JY1wEljgG1CPLMcsNzJBAPM4VWZwwRZEzhnqzqeolhMPOXKbJ7A2e717NJgmxDPkxSLoSdd4e6eWe717NJgmxDPExSLoSdc4Wqe5V7PLg22CfG4u7LjKc8bvYFtQjyPUywmHneF+6/xpHs9uzTYJsQzk2IxpG3509GjR4/+aaa6PKqWyQ29yN09TzBBRlFviZ+GgG1CPDMoM82oG5xrPjGTg8vMwU2jE2i3KgIH9xD96PTp06dPgbo8DdEouRHRi4/P5PA4E6QX4ZS6/CgK0r2J6ZQZZqZPnw7R083Nzc2nQV02QzSaIjfUxZlUdOYMDjOZoKhembQUBU4aA2wT4plGmW5m2rRpECVv+L1JIqNRsBRnTOcwgwmyFGuiwEljILTbZcE0eyCq/SLHG7/XVtFo9HV1DaT4enQGr84MJigaJcU3tFXUMV3VMZViMTF16tRC9zvzWne+Hp3OEzidCWLdc9IYYJsQzxTKVDNTpkyB3zmO+2lTOUxzGfecNAYInUdmMmWKmcmTJxvj/k2r+zd1rVOncJjKBOnu3yTufwecNAbh9rMcmWwP7NN+BQje0Fb79u17zVR8bd9UXp2pTNC+faYi7HNMV3VMolhMTJo0CXardwOQP/VH2PLFSbBz9xSewClMkPpDb/ki7AZOGgNsE+L5LWWSmd+6MnkSh8nu9ezSYJsQz28oFkO/cYWrebJ7Pbs02CbE4+7KjkmeN3oD24R4HqNYTDzmCt+gz3qm7dgmxCPd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4yHd4+HuShTYJsSDbZyCbUI82MYp2CbEg22cgm1CPNjGKdgmxINtnIJtQjzYxinYJsSDbZyCbUI82MYp2CbEg22cgm1CPNjGKdgmxINtnIJtQjzYxinYJsSDbZyCbUI82MYp2CbEg22cgm1CPNjGKdgmxINtnIJtQjzYxinYJsSDbZyCbUI82MYp2CbEg22cgm1CPNjGKdgmxINtnIJtQjzYxinYJsSDbZyCbUI82MYp2CbEg22cgm1CPI/BY6Y/MJamv+Dk2ufQ/qoPngNTKTjzllalewkqgY3rksE2IUHg/wH8gtmxSB8CAA==';

let grid = null;
// la mappa scompattata (una volta sola): Uint8Array di cols × rows
export async function loadMap() {
  if (grid) return grid;
  const bin = Uint8Array.from(atob(MAPPA), (c) => c.charCodeAt(0));
  // gli iPhone prima di iOS 16.4 non hanno DecompressionStream: lì la mappa si scompatta a mano (analisi Fable, G12)
  if (typeof DecompressionStream === 'undefined') return (grid = gunzip(bin));
  const out = new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip')));
  grid = new Uint8Array(await out.arrayBuffer());
  return grid;
}

// gzip scompattato a mano (inflate, RFC 1951): piccolo e lento, ma per i 7 KB della mappa basta
export function gunzip(src) {
  let p = 10;
  const flg = src[3];
  if (flg & 4) p += 2 + (src[p] | (src[p + 1] << 8));
  if (flg & 8) while (src[p++]);
  if (flg & 16) while (src[p++]);
  if (flg & 2) p += 2;
  let out = new Uint8Array(1 << 18), n = 0, bit = 0, buf = 0;
  const bits = (k) => { while (bit < k) { buf |= src[p++] << bit; bit += 8; } const v = buf & ((1 << k) - 1); buf >>>= k; bit -= k; return v; };
  const put = (b) => { if (n === out.length) { const o = new Uint8Array(n * 2); o.set(out); out = o; } out[n++] = b; };
  // tabella di Huffman: quanti codici per lunghezza e simboli in ordine
  const table = (lens) => {
    const count = new Uint16Array(16), sym = new Uint16Array(lens.length), off = new Uint16Array(16);
    for (const l of lens) count[l]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) off[i] = off[i - 1] + count[i - 1];
    for (let i = 0; i < lens.length; i++) if (lens[i]) sym[off[lens[i]]++] = i;
    return { count, sym };
  };
  const decode = (t) => {
    let code = 0, first = 0, index = 0;
    for (let l = 1; l < 16; l++) {
      code |= bits(1);
      const c = t.count[l];
      if (code - c < first) return t.sym[index + (code - first)];
      index += c; first = (first + c) << 1; code <<= 1;
    }
    throw new Error('mappa della gatta rovinata');
  };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  for (let last = 0; !last; ) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      buf = 0; bit = 0;
      const len = src[p] | (src[p + 1] << 8);
      p += 4;
      for (let i = 0; i < len; i++) put(src[p++]);
      continue;
    }
    let lit, dist;
    if (type === 1) {
      const l = new Uint8Array(288);
      l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288);
      lit = table(l); dist = table(new Uint8Array(30).fill(5));
    } else {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4;
      const ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], cl = new Uint8Array(19);
      for (let i = 0; i < nc; i++) cl[ord[i]] = bits(3);
      const ct = table(cl), all = new Uint8Array(nl + nd);
      for (let i = 0; i < nl + nd; ) {
        const s = decode(ct);
        if (s < 16) all[i++] = s;
        else if (s === 16) { const v = all[i - 1]; for (let r = 3 + bits(2); r--; ) all[i++] = v; }
        else if (s === 17) i += 3 + bits(3);
        else i += 11 + bits(7);
      }
      lit = table(all.subarray(0, nl)); dist = table(all.subarray(nl));
    }
    for (;;) {
      const s = decode(lit);
      if (s < 256) put(s);
      else if (s === 256) break;
      else {
        const k = s - 257, len = LB[k] + bits(LE[k]), d = decode(dist), back = DB[d] + bits(DE[d]);
        for (let i = 0; i < len; i++) put(out[n - back]);
      }
    }
  }
  return out.slice(0, n);
}
