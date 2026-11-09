using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using GameManagement.GameObjects;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement;
using CardBluePrints;
using GameManagement.Animators;
using UI;
using TacticalCardRPG.UI;

namespace TacticalCardRPG.UI
{
    class BonusDrawable
    {
        CardBonus bonus;
        Color drawColor = Color.Transparent;
        Card responsible;
        Vector2 cardPos;
        Action done;
        Action<Vector2, CardBonus> endOfFade;
        public BonusDrawable(CardBonus bonus, Card responsible, Vector2 from, Vector2 to, Action done, Action<Vector2, CardBonus> endOfFade)
        {
            this.done = done;
            this.bonus = bonus;
            this.responsible = responsible;
            cardPos = from;
            to -= from;
            new Animator(0.5f, Easing.EaseIn(EasingType.Cubic), (float x) => cardPos = from + x * to, StartFade);
            new Animator(0.5f, Easing.EaseIn(EasingType.Cubic), (float x) => drawColor = Color.White * (x));
            this.endOfFade = endOfFade;
        }
        void StartFade()
        {
            bonus.Apply();
            endOfFade(cardPos + new Vector2(64, 32), bonus);
            Color w = Color.White;
            new Waiter(0.5f, () => new Animator(0.3f, Easing.EaseIn(EasingType.Cubic), (float x) => drawColor = w * (1 - x), () => { if (done != null)new Waiter(.7f, done); }));
        }
        public void Draw(SpriteBatch s)
        {
            responsible.Draw(s, cardPos, 2, 0, drawColor);
        }
    }

    class UnitInFightDisplay : WindowObjectTable
    {
        Unit u;
        TextWindowObject ht, st, mt, rt;
        ImageWindowObject hi, si, mi, ri;
        int h, s, m, r;
        public UnitInFightDisplay(Unit u, bool displayZeroStats = true)
        {
            this.u = u;
            WindowObjectTable h = null, s = null, m = null, r = null;
            if (displayZeroStats || u.GetMaxHealth() > 0)
                h = (new WindowObject[2] { hi = new ImageWindowObject("icon_health2", 1), ht = new TextWindowObject("   ") }).makeTable(false);
            if (displayZeroStats || u.GetStealth() > 0)
                s = (new WindowObject[2] { si = new ImageWindowObject("icon_stealth2", 1), st = new TextWindowObject("   ") }).makeTable(false);
            if (displayZeroStats || u.GetMelee() > 0)
                m = (new WindowObject[2] { mi = new ImageWindowObject("icon_melee2", 1), mt = new TextWindowObject("   ") }).makeTable(false);
            if (displayZeroStats || u.GetRanged() > 0)
                r = (new WindowObject[2] { ri = new ImageWindowObject("icon_ranged2", 1), rt = new TextWindowObject("   ") }).makeTable(false);
            WindowObjectTable[] t = new WindowObjectTable[] { h, s, m, r };
            WindowObject[,] x = new WindowObject[2, 2];
            int counter = 0;
            foreach (WindowObjectTable tab in t)
                if (tab != null) { x[counter / 2, counter % 2] = tab; counter++; }
            this.SetObjects(new WindowObject[,] { { new CardDisplay(u, 2), x.makeTable() } });
            alignment = Alignment.MidCenter;
            setTexts();
        }
        void setTexts()
        {
            this.h = u.GetMaxHealth(); this.s = u.GetStealth(); this.m = u.GetMelee(); this.r = u.GetRanged();
            if (ht != null) ht.SetString(": " + ((u.GetHealth() != u.GetMaxHealth()) ? u.GetHealth() + "/" + u.GetMaxHealth() : "" + u.GetMaxHealth()));
            if (st != null) st.SetString(": " + u.GetStealth());
            if (mt != null) mt.SetString(": " + u.GetMelee());
            if (rt != null) rt.SetString(": " + u.GetRanged());
        }
        public override void Update(GameTime gameTime)
        {
            if (this.h != u.GetMaxHealth()) FlashGreen(ht, ": " + ((u.GetHealth() != u.GetMaxHealth()) ? u.GetHealth() + "/" + u.GetMaxHealth() : "" + u.GetMaxHealth()));
            if (this.s != u.GetStealth()) FlashGreen(st, ": " + u.GetStealth());
            if (this.m != u.GetMelee()) FlashGreen(mt, ": " + u.GetMelee());
            if (this.r != u.GetRanged()) FlashGreen(rt, ": " + u.GetRanged());
            this.h = u.GetMaxHealth(); this.s = u.GetStealth(); this.m = u.GetMelee(); this.r = u.GetRanged();
        }
        void FlashGreen(TextWindowObject t, string newtext)
        {
            new Animator(.2f, Easing.EaseIn(EasingType.Quadratic), (float x) => t.color.G = (byte)(x * 255),
                () => { t.SetString(newtext); new Animator(.4f, Easing.EaseOut(EasingType.Cubic), (float x) => t.color.G = (byte)((1 - x) * 255)); });
        }
    }
}
