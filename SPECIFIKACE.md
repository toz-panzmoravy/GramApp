# Aplikace "GramApp" — produktová specifikace a zadání

Lokální webová aplikace pro cukráře, která umožní:
- rychle zapisovat **suroviny**, jejich **balení** (množství + jednotka) a **cenu za balení**
- u surovin **udržovat historii cen** a zobrazovat jejich **vývoj**
- skládat **recepty** z uložených surovin a **automaticky počítat cenu receptu**
- vše provozovat **bez serveru** (offline), data ukládat **lokálně v prohlížeči** (IndexedDB)

## 1) Cíle a principy

- **Rychlost práce**: přidání suroviny/ceny na pár kliků, editace inline.
- **Transparentní historie cen**: u každé změny ceny je dohledatelné *kdy*, *za kolik*, volitelně *kde*.
- **Jednoduché výpočty**: cena v receptu je poměrná podle použitého množství.
- **Lokální data**: vše běží v prohlížeči na iMac i Windows, bez cloudu; podporovaný export/import JSON.

## 2) Rozsah (MVP)

### Suroviny
- CRUD surovin (název, jednotka, poznámka)
- definice balení: **velikost balení + jednotka balení** (např. 1000 g)
- aktuální cena za balení
- přidání nové ceny vytvoří záznam v historii
- přehled surovin v tabulce + vyhledávání

### Cenová historie
- seznam historických cen
- graf vývoje ceny v čase (minimálně pro jednu surovinu)

### Recepty
- CRUD receptů (název, kategorie, poznámka, počet porcí volitelně)
- přidávání řádků: surovina + množství + jednotka
- automatický výpočet ceny každého řádku a celkové ceny receptu

### Záloha dat
- export do JSON
- import z JSON (přepsat data nebo sloučit — dle implementace; v MVP stačí přepsat)

## 3) Jednotky a výpočty

### Jednotky
Podporované jednotky:
- hmotnost: `g`, `kg`
- objem: `ml`, `l`
- kusy: `ks`

> MVP bude počítat korektně pouze při použití stejné „rodiny“ jednotek (g↔kg, ml↔l) a pro `ks` jako kusová jednotka.

### Výpočet ceny suroviny v receptu

Nechť:
- `cenaZaBaleni` = aktuální cena za balení
- `velikostBaleni` = velikost balení převedená do základní jednotky (g nebo ml nebo ks)
- `pouziteMnozstvi` = množství v receptu převedené do stejné základní jednotky

Pak:
- `cenaZaJednotku = cenaZaBaleni / velikostBaleni`
- `cenaVRadku = cenaZaJednotku * pouziteMnozstvi`

Příklad:
- Cukr: 1000 g za 45 Kč → 1 g = 0,045 Kč
- V receptu 200 g → 200 × 0,045 = 9 Kč

## 4) Datový model (lokální databáze)

### Tabulky / kolekce

- `Ingredient`
  - `id`
  - `name`
  - `unit` (preferovaná jednotka použití v receptech)
  - `packageSize`
  - `packageUnit`
  - `currentPrice` (cena za balení)
  - `note`
  - `createdAt`, `updatedAt`

- `PriceHistory`
  - `id`
  - `ingredientId`
  - `price` (cena za balení)
  - `packageSize`, `packageUnit` (pro případ, že se mění i balení)
  - `shop` (volitelně)
  - `recordedAt`

- `Recipe`
  - `id`
  - `name`
  - `category`
  - `note`
  - `servings` (volitelně)
  - `createdAt`, `updatedAt`

- `RecipeIngredient`
  - `id`
  - `recipeId`
  - `ingredientId`
  - `amount`
  - `unit`

## 5) UI obrazovky

### Dashboard
- základní přehled (počty surovin, receptů)
- poslední změny cen (např. posledních 5)
- rychlé akce: „Přidat surovinu“, „Přidat recept“

### Suroviny
- tabulka surovin: název, balení, cena za balení, cena za jednotku (odvozeně), poslední změna
- vyhledávání

### Detail suroviny
- editace vlastností suroviny
- přidání nové ceny (s volitelným obchodem)
- graf ceny v čase
- tabulka historie cen

### Recepty
- seznam receptů + jejich celková cena
- filtrování dle kategorie

### Detail receptu
- řádky surovin (vybrat surovinu, zadat množství a jednotku)
- automatická cena řádku a celková cena

### Nastavení / Data
- export JSON
- import JSON

## 6) Nefunkční požadavky
- offline first, bez serveru
- data v IndexedDB, možnost exportu jako záloha
- české UI

