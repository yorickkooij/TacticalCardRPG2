using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using GameManagement.GameObjects;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement;
using UI;
using GameManagement.Sound;
using GameManagement.Animators;

namespace TacticalCardRPG.UI
{
    class CardInFight : WindowObject
    {
        const float transitionTime = 0.7f;

        static Texture2D load(string s) { return GameEnvironment.ResourceManager.getResource<Texture2D>(s); }
        Texture2D back = load("Cards/card_unit_attack"),
            melee = load("icon_melee_small"),
            stealth = load("icon_stealth_small"),
            ranged = load("icon_ranged_small"),
            health = load("icon_health_small");
        Texture2D attack;
        Texture2D sprite;
        SpriteFont font = Settings.textfont;
        public Color healthcolor = Color.Black;
        int power, displayHealth;
        Unit card;
        bool mirror;

        Vector2 spriteoffset = 2 * new Vector2(8, 8);
        Vector2 attackiconoffset = 2 * new Vector2(8, 46);
        Vector2 attackoffset = 2 * new Vector2(22, 46);
        Vector2 healthiconoffset = 2 * new Vector2(32, 46);
        Vector2 healthoffset = 2 * new Vector2(46, 46);

        public CardInFight(Unit c, AttackType t, bool mirror, Vector2 from, Vector2 to, Action whenDone = null)
        {
            switch (t)
            {
                case (AttackType.Melee): attack = melee; power = c.GetMelee(); break;
                case (AttackType.Ranged): attack = ranged; power = c.GetRanged(); break;
                case (AttackType.Stealth): attack = stealth; power = c.GetStealth(); break;
            }
            sprite = c.Sprite;
            this.mirror = mirror;
            card = c;
            Size = new Rectangle(0, 0, 128, 128);
            displayHealth = c.GetHealth();
            Vector2 movement = to - from;
            new Animator(.7f, Easing.EaseInOut(EasingType.Quadratic), (float x) => Offset.X = from.X + movement.X * x, whenDone);
            new Animator(.7f, Easing.EaseIn(EasingType.Quadratic), (float x) => Offset.Y = from.Y + movement.Y * x);
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            s.Draw(back, this.Offset, null, Color.White, 0, Vector2.Zero, 2, SpriteEffects.None, 0);
            s.Draw(sprite, this.Offset + spriteoffset, null, Color.White, 0, Vector2.Zero, 2, mirror ? SpriteEffects.FlipHorizontally : SpriteEffects.None, 0);

            s.Draw(attack, this.Offset + attackiconoffset, null, Color.White, 0, Vector2.Zero, 2, SpriteEffects.None, 0);
            s.DrawString(font, "" + power, this.Offset + attackoffset, Color.Black);

            s.Draw(health, this.Offset + healthiconoffset, null, Color.White, 0, Vector2.Zero, 2, SpriteEffects.None, 0);
            s.DrawString(font, "" + displayHealth, this.Offset + healthoffset, healthcolor);
        }
        public override void Update(GameTime gameTime)
        {
            updatecounter++;
            if (displayHealth > card.GetHealth())
            {
                if (updatecounter % 5 == 0)
                    displayHealth--;
            }
        }
        int updatecounter = 0;

    }
}
