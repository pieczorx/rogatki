A ticket inspector checks tickets; we count passengers. Here is the full list of what we record, with no asterisks.

> - We always record everyone's IP address, browser headers and visits. We do the statistics ourselves, on our own server.
> - Clicks and recognising your browser come in only with your consent.
> - Google adverts only with your consent. Without it, and without signing in through Google, that company never learns you were here.
> - An account is optional. Only the server knows your email, and nobody but you knows your password. We never ask for your surname or phone number.
> - The server remembers your character: its name, its looks and its belongings.
> - We don't sell data or swap it for anything, not even coal.

## Who is responsible {#kto}

Data controller: {kto}. You reach us through [issues on GitHub]({zgloszenia}). They are public, so leave out anything private. The [Contact](@kontakt) page explains how to do it quietly.

## What we know, and why {#co}

| What                                    | Why                                                                                                                                                                                                                                                                     | For how long                                                                                                                |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Character key**                       | A random string kept in your browser. It is how the game knows you are you. The server only stores its SHA-256 hash, and the key cannot be worked out from the hash.                                                                                                    | as long as the character exists                                                                                             |
| **Account**, if you make one            | Your email address, or the number Google or Facebook knows you by: it is how we recognise you on another device. If you have a password, also its hash, but never the password itself. Plus a list of signed-in devices: browser, system and the day of the last visit. | as long as the account exists                                                                                               |
| **Copy made when joining characters**   | When you turn two characters into one, we put both originals aside in case it was a mistake.                                                                                                                                                                            | 30 days                                                                                                                     |
| **Character's name, looks and country** | So that others can see who is blocking their track. We guess the country from your browser language, not your IP address. You can change it on a list or leave it out.                                                                                                  | as long as the character exists                                                                                             |
| **Progress**                            | Position, money, level, land, buildings, vehicles, album stamps, goals, what you add to the goal of the week, secrets found, where your points come from, who you paid and who paid you for tracks and toll gates, the toll prices you agreed to, friends, blocked players and the date of your last visit. In other words, a saved game.                       | as long as the character exists                                                                                             |
| **Messages on the in-game phone**       | So that they reach people who happen to be away.                                                                                                                                                                                                                        | the last {sms-rozmowa} per conversation and {sms-razem} per phone; removing a friend deletes the conversation on both sides |
| **Public chat**                         | The server passes your line to everyone playing at that moment.                                                                                                                                                                                                         | the server does not store it; other players lose it when they close the game, if not sooner                                 |
| **Album photos**                        | They stay in your browser. The server knows you have the stamp but does not see the picture unless you send it to somebody.                                                                                                                                             | until you clear your browser                                                                                                |
| **Photos sent to friends**              | A small copy waits on the server so that your friend can see it on the in-game phone. Only the two of you can see it, and camera notes such as place and date are cut out.                                                                                              | up to 60 days; deleting the character removes them at once                                                                  |
| **IP address and server logs**          | There is no connection without an IP address. The logs record the IP address, the time, the page opened, the page you came from and the browser's name. They help with faults and attacks.                                                                              | {logi}                                                                                                                      |
| **Visits**                              | Every time a page is opened or the server is asked for something: the time, the address opened, your full IP address, the page you came from and your [browser's headers](#statystyki). It tells us how many people come here, where from and what breaks.              | 12 months                                                                                                                   |
| **Game sessions and events**            | When and from which IP address you join and leave, goals, levels, what you build and buy, what the game refuses to do for you and how many messages you send, but never what they say. It shows where the game loses people.                                            | 12 months; deleting the character removes them at once                                                                      |
| **Statistics with consent**             | A random number for your browser, clicks, scrolling, time on page, panels opened and how smoothly the game runs. The full list is on the [Cookies](@cookies#statystyki) page.                                                                                           | until you withdraw consent, 13 months at most                                                                               |
| **Consent decisions**                   | When consent was given or refused and for what, the country and the browser's name, without the IP address. We have to be able to show that somebody really agreed.                                                                                                     | 3 years                                                                                                                     |
| **Script errors**                       | The text of the error, the page and the browser's name. No IP address and no character.                                                                                                                                                                                 | 12 months                                                                                                                   |

What the game keeps in the browser itself is covered on the [Cookies](@cookies) page. If you plug in a gamepad, the browser may ask for permission. Whatever you press on it stays in the browser.

## Statistics {#statystyki}

We do the counting ourselves, with our own program, on the same server as the game. No analytics company gets anything from us.

**Always, without asking,** we record what your browser sends anyway whenever a page is opened. We leave nothing on your device and read nothing from it. That means: the IP address, the browser's name and version, the system, the kind of device, languages, the page you came from, campaign and advert-click tags in the address, the "do not track me" signal and a few technical headers. The IP address together with the browser's name lets us join single page views into visits, and link them to the character somebody then plays. We guess the country from the language or, if we have a list of addresses, from the IP address.

**Only with your consent** do we add a random number for your browser and what you do on the page. The number connects visits from different days and IP addresses.

**Never** do the statistics contain the text of messages and chat, email addresses, passwords, keys, codes or the contents of cookies. The program cuts them out before anything reaches the database.

After the time given in the table only totals remain, such as how many people came on a given day. There is nobody in particular in them.

### How to object {#sprzeciw}

You can also say no to the things we always record. We will then delete what we have and stop recording any more. Issues are public, so don't put your IP address in one. Do this instead:

1. Make up any word and open `{strona}/sprzeciw-your-word` ("sprzeciw" is Polish for "objection"). You will see a "no such page" message, which is fine.
2. [Open an issue]({zgloszenia}) with that word. It lets us find your visits. If you play, add your character's name.

## Accounts and signing in {#konto}

You don't need an account to play. It helps if you want your character to survive a cleared browser or join you on another device. There are four ways in, and we take no more from each than we need:

- **Email and password.** We don't store the password anywhere. What we keep is a hash made with a random extra (scrypt), and we only compare what you type with that. A hash can't be turned back into a password, but a short or popular one can be guessed, so make yours long. You confirm your address and any new password with a code from an email.
- **Code by email.** The email is delivered on our behalf by Resend (Plus Five Five, Inc., United States). They see the address and the message, and keep them for 30 days.
- **Google.** We get your account number, your email address and whether it has been verified. No name, no photo, no contacts.
- **Facebook.** We only take the number Facebook knows you by in this game. Facebook's window will mention your name and picture, because it always does, but we don't fetch them.

The button takes you to Google or Facebook and back. Until you press it, signing in tells them nothing. Once you do, they know you are signing in to Wykolejka and follow their own rules: [Google](https://policies.google.com/privacy), [Facebook](https://www.facebook.com/privacy/policy/).

Nobody else sees your email address, and even you only see it with the middle covered up. We write only with a code, and only when somebody asks for one. We remember the code for 10 minutes, along with the hash of the password it is going to set.

To stop people from guessing passwords, the server counts mistakes for an email address and an IP address, and forgets them a day after the last one. For up to 30 days it also remembers the IP addresses that have signed in to an account successfully, so that somebody else's mistakes don't hold you up. All of this is kept in memory only and is forgotten at every restart.

## On what legal basis {#podstawa}

- **Character, account, messages and chat:** without them there is no game to give you when you press Play. That is performance of a contract, namely the [terms](@regulamin) (Article 6(1)(b) GDPR).
- **IP address, logs, backups and issues:** we want the server to work and nobody to break it. That is a legitimate interest (Article 6(1)(f) GDPR).
- **Visits, game sessions and events:** we want to know how many people come here, how they hear about us and where the game loses them, and to tell people from robots. That is a legitimate interest too (point (f)), and you can [object](#sprzeciw).
- **Statistics with a browser number and Google adverts:** your consent (Article 6(1)(a) GDPR). You can withdraw it at any time; whatever happened before that stays lawful.
- **Consent decisions:** the law requires us to be able to show them (Article 6(1)(c) GDPR in connection with Article 7(1)).

You don't have to give us any of it, but without a key and a name the game doesn't know who to let in. The statistics are there to improve the game, not to judge people, and we make no automated decisions about anyone. Fines in the game are automatic, but you pay them in a currency that does not exist.

## Google adverts {#reklamy}

Part of the server bill is paid by adverts from Google AdSense. We ask you about them outright. Until you agree, no Google script runs on the website or in the game.

If you agree, Google and the companies it works with use cookies and similar identifiers. They receive your IP address, details of your browser and device, and which page you are looking at. Cookies let them choose adverts based on your visits here and to other websites, count how often adverts are shown and catch fraud. A separate Google window asks about the details and lists the companies.

**Google gets nothing from the game itself:** not your character's name, not your messages, not your key.

Google Ireland Limited decides for itself what it does with this data, so it is a separate controller. The data may also reach Google in the United States, which has joined the EU-US Data Privacy Framework. Google's own pages say more: [how Google uses information from its partners' sites](https://policies.google.com/technologies/partner-sites) and its [privacy policy](https://policies.google.com/privacy).

To change your mind, use the "Change cookie consent" link in the footer or look in the game's settings, under "Privacy". You can also turn off personalised adverts for your whole Google account in [My Ad Center](https://myadcenter.google.com). Or you can switch adverts off for good with a single payment in the game, in which case we note next to your character that it has none.

## What others can see {#inni}

- **Everyone in the game:** your character's name, looks, country, level and title, and when they are nearby, where it is standing. Land, buildings and vehicles carry the name of the character that owns them.
- **The owner of tracks or toll gates you use:** your character's name and how much in-game money it has paid them.
- **Friends on your phone:** whether you are playing, where you are, where your marker is (you can turn that off on the map) and what is on your shelf.
- **The whole internet:** the list of top players on this website, with the character's name, country and results.

So please don't use your real full name for your character. "Sandwich Man" will do nicely.

Messages on the in-game phone are **not end-to-end encrypted**. They sit in the world file on the server and could technically be read there. We only look when somebody reports abuse, when something breaks or when the law requires it. Don't write passwords in them, or anything you wouldn't say out loud on a platform.

## Where the data lives {#gdzie}

The server is in France, with OVHcloud, so inside the European Union. OVHcloud provides the machine and processes the data on it on our behalf. The connection is encrypted. Unless you agree to [Google adverts](#reklamy), there are no scripts, fonts or widgets from other companies, either on the website or in the game.

We don't send game data outside the European Economic Area. The exception is [signing in](#konto): Resend, Google and Facebook also operate in the United States. Resend has joined the EU–US Data Privacy Framework and uses standard contractual clauses. If you write to us through GitHub, you are using an American company with a privacy policy of its own. Beyond that, we only hand data over to those the law tells us to.

## Purchases and banners {#zakupy}

- **Payment.** Stripe handles it, as a data controller in its own right. We send it the purchase and character numbers, the name of the item and the price; you give it your card or bank details and your email. It may also process them in the United States. See [Stripe's privacy policy](https://stripe.com/privacy).
- **Purchase.** We record which character bought what, for how much, when and under which payment number. We never receive your card number, and we only see your email and surname in the Stripe dashboard. We keep this for as long as the character exists, and for our accounts for as long as tax law requires, usually 5 years. With a banner, we also remember a hash of the place the order came from, so that one household can't send us a hundred at once. We delete it once the banner is approved, or a day after it is rejected or the account is deleted. If deleting an account leads to a refund for a banner or a pass, a hash of the place and of the way you signed in stays for another 30 days. Nobody can read an address from it, but it stops people from resetting the limit on cancellations by deleting their account.
- **Monthly Pass.** With a subscription, we remember its number at Stripe, the price, the date of the next payment and whether the last one went through. Only Stripe keeps your card details. We also record which character used a pass code, and when. Once the account is deleted, the character's number disappears from the subscription and the codes. Everyone can see the small pass mark next to your name.
- **Banner picture.** Your browser redraws it before sending anything, so the place and time a photo was taken never reach the server. Once approved, everyone can see it. When the paid time runs out, it waits another 60 days in case you extend it, and then disappears too. A rejected picture disappears from the server within a few hours, and from backups once newer ones push them out.
- **Reports and decisions.** Until a decision is made, we remember who reported a banner, why, and a hash of the place the report came from. That stops one person from posing as three. The banner's author can't see who reported it. The decision log, with the character's number and the reason, is kept so that an appeal can be looked into.

A purchase is performance of a contract (Article 6(1)(b) GDPR), and keeping accounts is a legal obligation (point (c)). Checking banners and reports is our legitimate interest: not just anything can hang by a road everyone shares (point (f)).

## For how long {#dlugo}

Your character and account wait for as long as the game runs, or until you delete them. Nobody likes coming home to an empty plot.

Statistics have their own time limits, given [in the table](#co). Whatever is too old is deleted from them every day.

Before every new version we make a backup of the world and the statistics, and keep the last seven. When the map changes so much that the world has to start again, the old one goes into an archive.

## How to delete your character and account {#usun}

**In the game, right away.** Open the settings, then "Account", and press "Delete account and character" at the bottom. What exactly goes and what stays is explained in [How to delete your account and data](@usuwanie).

**From your browser only.** Clear this site's data in your browser settings. The key goes, and the character itself stays in the world. You can only get back to it through an account, or with a copy of the character code.

**If you can no longer get into the game.**

1. [Open an issue]({zgloszenia}) with your character's name and any word you make up.
2. In the game, change your character's name to that word. That tells us it is yours and not a neighbour's you have fallen out with.
3. Within a month at most we delete the character, its messages and its friendships, from the archived old world too. Buildings and tracks may stay, but without a name on them. The character disappears from backups once newer ones push them out.

**Never paste your character code into an issue.** Whoever has the code has the character.

## Your rights {#prawa}

You can ask to see your data and get a copy, or to have it corrected, deleted, restricted or moved elsewhere. You can also object to anything we do on the basis of legitimate interest; for statistics, [here is how](#sprzeciw). The name, looks and country you can change yourself, in the game, right away.

An [issue]({zgloszenia}) is all it takes. We reply within a month at most and may ask you to prove the character is yours, for example in the way described under deletion.

If we get something wrong, you can also complain to the Polish data protection authority, the President of UODO ([uodo.gov.pl](https://uodo.gov.pl)), or to the authority in your own EU country.

## Children {#dzieci}

The game is not meant for anyone under 13. If you are under 16, show this page to a parent or guardian first. We don't ask for your age and don't record it anywhere, which is why we ask anyone under 16 to decline statistics and Google adverts. If a child has written something private in the game, tell us and we will remove it.

## Changes {#zmiany}

When the game changes, so does this text. The date at the top says when, and the [history in the repository]({repo}/commits/main/src/strona/tresc/prawne) says exactly what.
