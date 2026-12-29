# arabic-slug-js

[English](README.md) | العربية

مكتبة بلغة TypeScript وJavaScript، لا تعتمد على أي مكتبات خارجية، لتحويل النصوص العربية والمختلطة بالأحرف اللاتينية إلى معرّفات صالحة للاستخدام في روابط الويب (slugs).

تحذف معظم مكتبات إنشاء معرّفات الروابط الأحرف العربية بالكامل أو تتركها بترميز النسبة المئوية. أما `arabic-slug-js` فتحوّل الأحرف العربية إلى أحرف لاتينية، وتزيل التشكيل والتطويل، وتحوّل الأرقام العربية (٠١٢٣) إلى الأرقام الغربية، مع إمكانية الاحتفاظ بالأحرف العربية لإنشاء روابط عربية سهلة القراءة.

## التثبيت

```bash
npm install @mohmad-dev/arabic-slug-js
```

تتطلب المكتبة Node.js 18 أو إصدارًا أحدث، أو أي متصفح حديث أو أداة تجميع حديثة. وتدعم ESM وCommonJS وتوفّر تعريفات الأنواع الخاصة بـ TypeScript، دون أي اعتماديات خارجية أثناء التشغيل.

## الاستخدام

```ts
import { arabicSlug } from "@mohmad-dev/arabic-slug-js";

arabicSlug("مرحبا بالعالم");
// "mrhba-balaalm"

arabicSlug("القاهرة ٢٠٢٦");
// "alqahra-2026"

arabicSlug("Hello مرحبا World");
// "hello-mrhba-world"

arabicSlug("مُحَمَّد");
// "muhammad"  (vocalised input keeps its short vowels; shadda doubles)

arabicSlug("Café Über");
// "cafe-uber"
```

تدعم المكتبة أيضًا CommonJS:

```js
const { arabicSlug } = require("@mohmad-dev/arabic-slug-js");
```

## إنشاء معرّفات روابط فريدة

تعيد الدالة `makeUniqueSlug(base, existing, options?)` القيمة `base` إذا لم تكن مستخدمة مسبقًا، وإلا فإنها تضيف `-2` أو `-3` وهكذا. لا تميّز المطابقة بين الأحرف اللاتينية الكبيرة والصغيرة.

يمكن تمرير `{ separator }` لاستخدام فاصل مختلف عن `-`. وإذا كانت قيمة `base` فارغة، فإن الدالة تُطلق خطأً، لذلك ينبغي توفير قيمة بديلة للعناوين التي لا تحتوي على أحرف أو أرقام.

```js
import { arabicSlug, makeUniqueSlug } from "@mohmad-dev/arabic-slug-js";

const taken = new Set(["my-first-post"]); // slugs already saved in your CMS
const base = arabicSlug("My First Post") || "post";
const slug = makeUniqueSlug(base, taken);

console.log(slug); // "my-first-post-2"
taken.add(slug);
```

## خيارات التخصيص

```ts
arabicSlug(input, {
  separator: "-",      // between words; "" joins words directly
  lowercase: true,     // lowercase Latin letters
  maxLength: 60,       // truncate at a word boundary when possible
  preserveArabic: false,
  replacements: {},    // custom string map applied before transliteration
});
```

| الخيار | النوع | القيمة الافتراضية | الوصف |
| --- | --- | --- | --- |
| `separator` | `string` | `"-"` | الفاصل بين الكلمات. يجب ألا يحتوي على أحرف أو أرقام. |
| `lowercase` | `boolean` | `true` | تحويل الأحرف اللاتينية إلى أحرف صغيرة. |
| `maxLength` | `number` | — | الحد الأقصى لطول معرّف الرابط، مع مراعاة حدود الكلمات قدر الإمكان وعدم انتهائه بفاصل. |
| `preserveArabic` | `boolean` | `false` | الاحتفاظ بالأحرف العربية بدلًا من تحويلها إلى أحرف لاتينية. |
| `replacements` | `Record<string, string>` | — | استبدالات مخصصة تُطبّق قبل القواعد المدمجة، بدءًا من أطول مفتاح وفي مرور واحد. |

```ts
arabicSlug("مرحبا بالعالم", { separator: "_" });
// "mrhba_balaalm"

arabicSlug("Hello مرحبا", { lowercase: false });
// "Hello-mrhba"

arabicSlug("مرحبا بالعالم", { maxLength: 8 });
// "mrhba"

arabicSlug("مرحبا بالعالم!", { preserveArabic: true });
// "مرحبا-بالعالم"
```

عند استخدام `preserveArabic`، يستمر حذف التشكيل والتطويل وتحويل الأرقام العربية إلى الأرقام الغربية، مما ينتج معرّف رابط عربيًا واضحًا وسهل القراءة.

```ts
arabicSlug("مدرسة القاهرة ٢٠٢٦ & C++", {
  replacements: { مدرسة: "school", "C++": "cpp", "&": "plus" },
  preserveArabic: true,
});
// "school-القاهرة-2026-plus-cpp"
```

تُطبّق الاستبدالات المخصصة `replacements` قبل قواعد التحويل وإزالة العلامات المدمجة، بدءًا من أطول مفتاح وفي مرور واحد. لذلك تكون لها الأولوية على قواعد التحويل الافتراضية، بما فيها تحويل `&` إلى `"and"` أو `"و"`، وعلى خيار `preserveArabic`. أما النص العربي غير المطابق للاستبدالات، فيخضع لخيار `preserveArabic`.

## الدالة `transliterateArabic`

إذا كنت تحتاج فقط إلى تحويل الأحرف العربية إلى أحرف لاتينية، مع الاحتفاظ بالمسافات وعلامات الترقيم:

```ts
import { transliterateArabic } from "@mohmad-dev/arabic-slug-js";

transliterateArabic("مُحَمَّد في القاهرة ٢٠٢٦!");
// "muhammad fy alqahra 2026!"
```

تُصدّر الدالة `slugifyArabic` أيضًا بوصفها اسمًا بديلًا للدالة `arabicSlug`، التي تُعدّ التصدير الافتراضي للمكتبة.

## آلية التحويل إلى الأحرف اللاتينية

- يُقابل كل حرف عربي تمثيل لاتيني ثابت، مثل `ش` → `sh` و`خ` → `kh` و`ة` → `a` و`ع` → `a`، بما في ذلك بعض الأحرف الشائعة في الفارسية والأردية مثل `پ` → `p` و`چ` → `ch` و`گ` → `g`.
- يُزال التشكيل، لكن إذا كان النص مشكولًا، تساهم الحركات القصيرة في تمثيل النطق، وتؤدي الشدة إلى تكرار الحرف. لذلك تتحول `مُحَمَّد` إلى `muhammad` بدلًا من `mhmd`.
- تتحول الأرقام العربية `٠-٩` والأرقام العربية الممتدة `۰-۹` إلى `0-9`.
- تُزال العلامات من الأحرف اللاتينية، مثل `café` → `cafe`، وتتحول `&` إلى `and`، وتُحذف الفواصل العليا، مثل `don't` → `dont`. كما تُستبدل المجموعات المتتالية من المسافات وعلامات الترقيم بفاصل واحد.

### القيود

يعتمد التحويل على مقابلة الأحرف حرفًا بحرف، وليس على النطق الكامل للكلمات. فالنص العربي غير المشكول لا يتضمن الحركات القصيرة، ولذلك تتحول `محمد` إلى `mhmd`. كذلك لا يُراعى إدغام لام التعريف مع الحروف الشمسية، فتتحول `الشمس` إلى `alshms` وليس `ash-shams`.

قد تنتج نصوص مختلفة معرّف الرابط نفسه، ولذلك يمكن استخدام `makeUniqueSlug` لمنع التكرار. كما قد ينتج عن العناوين التي تتكون من الرموز فقط معرّف رابط فارغ، مما يستلزم استخدام قيمة بديلة.

تجعل هذه الآلية معرّفات الروابط ثابتة وقابلة للتوقع، وهو ما يناسب عناوين المقالات وأسماء المنتجات ومنشورات المدونات.

## التطوير

```bash
npm install
npm test       # builds ESM + CJS, then runs node:test suites
npm run build  # tsc -> dist/esm + dist/cjs
npm run typecheck
```

## مكتبات ذات صلة

تُعدّ هذه المكتبة جزءًا من مجموعة مكتبات لا تعتمد على مكتبات خارجية، ومخصصة للتطبيقات العربية والمصرية:

- [`@mohmad-dev/egypt-id-js`](https://www.npmjs.com/package/@mohmad-dev/egypt-id-js) — تحليل الأرقام القومية المصرية والتحقق من صحتها.
- [`@mohmad-dev/eg-phone-js`](https://github.com/mohmad-dev/eg-phone-js) — التحقق من أرقام الهواتف المحمولة المصرية وتنسيقها وتحديد شركات الاتصالات.
- [`@mohmad-dev/arabic-money-js`](https://github.com/mohmad-dev/arabic-money-js) — تنسيق المبالغ المالية العربية وتحليلها بدقة الوحدات النقدية الفرعية.
- [`@mohmad-dev/arabic-slug-js`](https://github.com/mohmad-dev/arabic-slug-js) — تحويل النصوص العربية إلى معرّفات روابط صالحة للاستخدام.
- [`@mohmad-dev/arabic-amount-words-js`](https://github.com/mohmad-dev/arabic-amount-words-js) — كتابة الأرقام بالحروف العربية والتفقيط للفواتير والشيكات.
- [`@mohmad-dev/arabic-helpers-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-helpers-js) — أدوات مساعدة للتواريخ والأرقام والنصوص وأرقام الهواتف العربية.

## الترخيص

[MIT](LICENSE) © Mohamed Ahmed Marai Omar
