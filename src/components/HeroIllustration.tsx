import { PiggyBank, Recycle, Star } from 'lucide-react';
import { formatCurrency, formatNumber } from '../lib/format';

interface HeroIllustrationProps {
  hasData: boolean;
  wasteKg?: number;
  savingsTl?: number;
  starMaterial?: string | null;
}

/**
 * Hero illüstrasyonu: başında filiz açan, el sallayan sevimli bir Dünya.
 * Katmanlar: güneş, bulut, tepeler, maskot, ön bitkiler ve küçük süslemeler.
 */
export function HeroIllustration({
  hasData,
  wasteKg = 0,
  savingsTl = 0,
  starMaterial = null,
}: HeroIllustrationProps) {
  return (
    <div className="hero-art">
      <div className="hero-art__panel">
        <svg
          className="hero-art__scene"
          viewBox="0 0 520 565"
          role="img"
          aria-label="Başında yeşil bir filiz açan, el sallayan sevimli bir dünya illüstrasyonu"
        >
          {/* yörünge */}
          <ellipse
            cx="260"
            cy="316"
            rx="228"
            ry="214"
            fill="none"
            stroke="#FFF5D6"
            strokeWidth="2.6"
            strokeDasharray="1 14"
            strokeLinecap="round"
            opacity="0.9"
          />

          {/* güneş */}
          <g className="sun">
            <circle cx="92" cy="104" r="52" fill="#FFF1BC" />
            <g stroke="#17372A" strokeWidth="4.5" strokeLinecap="round" opacity="0.8">
              <line x1="92" y1="28" x2="92" y2="40" />
              <line x1="39" y1="51" x2="48" y2="60" />
              <line x1="25" y1="104" x2="37" y2="104" />
              <line x1="147" y1="104" x2="159" y2="104" />
              <line x1="39" y1="157" x2="48" y2="148" />
            </g>
          </g>

          {/* bulut */}
          <g transform="translate(316 138)">
            <g className="cloud">
              <path
                d="M 18 48 C 4 48 -2 34 8 26 C 6 12 22 2 36 8 C 44 -4 66 -6 76 8 C 92 4 106 16 104 30 C 118 32 122 46 110 48 Z"
                fill="#FFF8E6"
              />
            </g>
          </g>

          {/* uçuşan yapraklar */}
          <g transform="translate(66 226) rotate(-24)">
            <path
              d="M 0 0 C -7 -19 4 -40 25 -48 C 32 -27 23 -6 0 0 Z"
              fill="#D8EC7A"
              stroke="#17372A"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M 3 -4 C 9 -17 15 -30 22 -42"
              fill="none"
              stroke="#17372A"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
          <g transform="translate(462 204) rotate(32)">
            <path
              d="M 0 0 C -5 -16 4 -33 22 -40 C 27 -23 19 -6 0 0 Z"
              fill="#4E9D6B"
              stroke="#17372A"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M 3 -4 C 8 -15 13 -25 18 -35"
              fill="none"
              stroke="#17372A"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>

          {/* arka tepe */}
          <path
            d="M 0 436 C 84 374 178 356 270 400 C 352 440 430 398 520 366 L 520 565 L 0 565 Z"
            fill="#7DB174"
          />
          <path
            d="M 0 452 C 86 402 172 386 254 418 C 332 448 420 414 520 388 L 520 565 L 0 565 Z"
            fill="#5E9C6B"
            opacity="0.55"
          />

          {/* sevimli dünya + filiz */}
          <g transform="translate(0 12)">
            <g className="mascot">
              <circle cx="260" cy="310" r="125" fill="#7FBBD4" stroke="#17372A" strokeWidth="5.5" />
              <path
                d="M 173 254 A 112 112 0 0 1 212 205"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.5"
              />

              {/* kıtalar */}
              <path
                d="M 151 288 C 165 262 194 240 216 226 C 226 242 217 266 200 279 C 188 288 187 310 172 322 C 158 317 147 303 151 288 Z"
                fill="#8FC47E"
                stroke="#17372A"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <path
                d="M 335 246 C 357 263 372 290 367 318 C 364 340 344 350 327 342 C 323 324 335 310 329 292 C 322 271 324 256 335 246 Z"
                fill="#8FC47E"
                stroke="#17372A"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />

              {/* yüz */}
              <ellipse cx="232" cy="301" rx="7" ry="9" fill="#17372A" />
              <ellipse cx="288" cy="301" rx="7" ry="9" fill="#17372A" />
              <circle cx="234.5" cy="297.5" r="2.3" fill="#FFF8E4" />
              <circle cx="290.5" cy="297.5" r="2.3" fill="#FFF8E4" />
              <ellipse cx="205" cy="324" rx="13" ry="8" fill="#F29C86" opacity="0.85" />
              <ellipse cx="315" cy="324" rx="13" ry="8" fill="#F29C86" opacity="0.85" />
              <path
                d="M 241 324 Q 260 345 279 324"
                fill="none"
                stroke="#17372A"
                strokeWidth="5.5"
                strokeLinecap="round"
              />

              {/* filiz */}
              <path
                d="M 260 190 C 255 168 265 150 259 128"
                fill="none"
                stroke="#17372A"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <g className="leaf leaf--left">
                <path
                  d="M 258 154 C 237 155 216 143 213 119 C 239 114 260 131 261 151 Z"
                  fill="#4E9D6B"
                  stroke="#17372A"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M 255 148 C 243 140 231 131 223 122"
                  fill="none"
                  stroke="#17372A"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              </g>
              <g className="leaf leaf--right">
                <path
                  d="M 261 141 C 263 116 286 102 311 104 C 308 130 287 145 261 143 Z"
                  fill="#82C27B"
                  stroke="#17372A"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M 264 138 C 277 126 291 116 302 111"
                  fill="none"
                  stroke="#17372A"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              </g>
            </g>
          </g>

          {/* kollar */}
          <g className="arm arm--wave">
            <path
              d="M 143 344 C 118 338 102 316 105 292"
              fill="none"
              stroke="#17372A"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <circle cx="105" cy="286" r="11" fill="#F8E8BC" stroke="#17372A" strokeWidth="4.5" />
          </g>
          <g>
            <path
              d="M 380 354 C 402 364 414 384 416 404"
              fill="none"
              stroke="#17372A"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <circle cx="417" cy="410" r="11" fill="#F8E8BC" stroke="#17372A" strokeWidth="4.5" />
          </g>

          {/* ön tepe */}
          <path
            d="M 0 470 C 108 414 204 420 302 458 C 382 490 452 470 520 442 L 520 565 L 0 565 Z"
            fill="#1E4D3A"
          />
          <path
            d="M 0 492 C 120 442 218 450 306 484 C 388 516 456 496 520 470 L 520 565 L 0 565 Z"
            fill="#173D2F"
            opacity="0.6"
          />

          {/* sol bitkiler + papatya */}
          <g>
            <path
              d="M 92 556 C 92 520 82 496 62 474"
              fill="none"
              stroke="#D8EC7A"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M 84 518 C 62 514 46 498 44 478 C 64 476 82 492 86 512 Z"
              fill="#5FA073"
            />
            <path
              d="M 89 502 C 106 494 116 480 118 462 C 100 464 88 478 89 496 Z"
              fill="#D8EC7A"
            />
            <g transform="translate(61 468)">
              <circle cx="0" cy="-12" r="9" fill="#FFF8E4" />
              <circle cx="11.5" cy="-4" r="9" fill="#FFF8E4" />
              <circle cx="7" cy="10" r="9" fill="#FFF8E4" />
              <circle cx="-7" cy="10" r="9" fill="#FFF8E4" />
              <circle cx="-11.5" cy="-4" r="9" fill="#FFF8E4" />
              <circle cx="0" cy="0" r="7.5" fill="#F0B24A" />
            </g>
            <path
              d="M 126 560 C 124 532 132 512 150 500 C 148 524 142 544 138 560 Z"
              fill="#3F7F5C"
            />
            <path
              d="M 146 560 C 152 538 166 524 184 522 C 178 540 166 552 156 560 Z"
              fill="#5FA073"
            />
          </g>

          {/* sağ bitkiler + papatya */}
          <g>
            <path
              d="M 436 558 C 434 528 444 504 462 490"
              fill="none"
              stroke="#D8EC7A"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M 440 526 C 458 522 472 508 476 490 C 456 490 442 504 439 520 Z"
              fill="#5FA073"
            />
            <path
              d="M 434 512 C 418 502 410 486 410 470 C 428 474 438 490 436 506 Z"
              fill="#D8EC7A"
            />
            <g transform="translate(464 486)">
              <circle cx="0" cy="-11" r="8.5" fill="#FFF8E4" />
              <circle cx="10.5" cy="-3.5" r="8.5" fill="#FFF8E4" />
              <circle cx="6.5" cy="9" r="8.5" fill="#FFF8E4" />
              <circle cx="-6.5" cy="9" r="8.5" fill="#FFF8E4" />
              <circle cx="-10.5" cy="-3.5" r="8.5" fill="#FFF8E4" />
              <circle cx="0" cy="0" r="7" fill="#F0B24A" />
            </g>
            <path
              d="M 392 562 C 396 540 384 522 366 514 C 368 536 374 548 380 562 Z"
              fill="#3F7F5C"
            />
            <path
              d="M 412 562 C 410 542 420 524 438 518 C 434 538 424 552 418 562 Z"
              fill="#5FA073"
            />
          </g>

          {/* küçük otlar & parıltılar */}
          <g stroke="#D8EC7A" strokeWidth="3.5" strokeLinecap="round" opacity="0.65">
            <path d="M 206 538 C 206 530 204 524 200 518" fill="none" />
            <path d="M 212 538 C 214 528 218 522 224 518" fill="none" />
            <path d="M 312 548 C 312 540 310 534 306 528" fill="none" />
            <path d="M 318 548 C 320 538 324 532 330 528" fill="none" />
          </g>
          <g fill="#FFF8E4">
            <path d="M 432 286 Q 434 302 450 304 Q 434 306 432 322 Q 430 306 414 304 Q 430 302 432 286 Z" />
            <path d="M 76 368 Q 78 380 90 382 Q 78 384 76 396 Q 74 384 62 382 Q 74 380 76 368 Z" opacity="0.92" />
          </g>
          <path
            d="M 464 392 Q 465 400 473 401 Q 465 402 464 410 Q 463 402 455 401 Q 463 400 464 392 Z"
            fill="#17372A"
            opacity="0.7"
          />
          <circle cx="286" cy="126" r="5" fill="#FFF8E4" opacity="0.9" />
          <circle cx="156" cy="246" r="4" fill="#17372A" opacity="0.45" />
        </svg>

        {hasData && starMaterial && (
          <div className="hero-art__star" aria-label={`Bu ayın yıldızı: ${starMaterial}`}>
            <Star size={15} strokeWidth={2.2} fill="#17372A" />
            <span>Bu ayın yıldızı</span>
            <strong>{starMaterial}</strong>
          </div>
        )}
      </div>

      {hasData && (
        <>
          <div className="float-card float-card--waste" aria-hidden="true">
            <span className="float-card__icon float-card__icon--green">
              <Recycle size={20} strokeWidth={2.2} />
            </span>
            <div className="float-card__body">
              <span className="float-card__eyebrow">Bu ay toplanan</span>
              <strong>{formatNumber(wasteKg)} kg</strong>
              <span className="float-card__sub">geri dönüştürüldü</span>
            </div>
          </div>
          <div className="float-card float-card--saving" aria-hidden="true">
            <span className="float-card__icon float-card__icon--amber">
              <PiggyBank size={20} strokeWidth={2.2} />
            </span>
            <div className="float-card__body">
              <span className="float-card__eyebrow">Fatura tasarrufu</span>
              <strong>{formatCurrency(savingsTl)}</strong>
              <span className="float-card__sub">bu ay cebimizde kaldı</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
