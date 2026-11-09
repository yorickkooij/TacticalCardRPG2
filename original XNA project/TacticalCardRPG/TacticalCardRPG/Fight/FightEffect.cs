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
    class FightEffect : AnimatedGameObject
    {
        protected float animTime = 1f;
        protected float time;
        Action whenDone;
        protected FightEffect(GameObject parent, Animation anim, Action whenDone)
            : base("", Vector2.Zero, anim)
        {
            this.whenDone = whenDone;
            position = parent.BoundingBox.Center.Vector2() - new Vector2(anim.Width, anim.Height);
        }
        protected FightEffect(Vector2 position, Animation anim, Action whenDone)
            : base("", position, anim)
        {
            this.whenDone = whenDone;
            this.position = position - new Vector2(anim.Width, anim.Height);
        }
        public override void Update(GameTime gameTime)
        {
            current.Update(gameTime);
            time += (float)gameTime.ElapsedGameTime.TotalSeconds;

            if (time >= animTime)
            {
                time = 1f;
                if (whenDone != null)
                    whenDone();
            }
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            current.Draw(GlobalPosition, s, 2);
        }
        public void SetTime(float time)
        {
            animTime = time;
        }
        public static FightEffect Slash(GameObject parent, Action whenDone = null)
        {
            switch (GameEnvironment.Random.Next() % 3)
            {
                case (0): return new FightEffect(parent, new Animation("Effects/Slash1", 1, 1, 1, 1), whenDone);
                case (1): return new FightEffect(parent, new Animation("Effects/Slash2", 1, 1, 1, 1), whenDone);
                case (2): return new FightEffect(parent, new Animation("Effects/Slash3", 1, 1, 1, 1), whenDone);
                default: return new FightEffect(parent, new Animation("Effects/Slash1", 1, 1, 1, 1), whenDone);
            }
        }
        public static FightEffect StealthHit(GameObject parent, Action whenDone = null)
        {
            return new FightEffect(parent, new Animation("Effects/hitbystealth", 3, 4, 12, 1f / 12), whenDone);
        }
        public static FightEffect ArrowHit(GameObject parent, Action whenDone = null)
        {
            return new FightEffect(parent, new Animation("Effects/hitbyarrow", 3, 4, 12, 1f / 12), whenDone);
        }
        public static FightEffect Fade(GameObject parent, Action whenDone = null)
        {
            FightEffect fade = new FightEffect(parent, new Animation("Effects/fade", 4, 4, 16, 1f / 16), whenDone);
            fade.SetTime(1f);
            return fade;
        }
    }

    class ClashEffect : FightEffect
    {
        public float startscale = 12;
        public ClashEffect(Vector2 position, Action whenDone)
            : base(position, new Animation("Effects/clash", 2, 2, 3, .4f), whenDone)
        {
            this.position = position;
            SoundManager.PlaySound("Sound/swords", true);
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            current.CustomDraw(position, s, startscale + 10 * tween2 - 6 * percentage, 4 * tween1, tween2);
        }
        float percentage
        {
            get { return time / animTime; }
        }
        float tween1
        {
            get { return (float)(Math.Sin(.5f * percentage * Math.PI)); }
        }
        float tween2
        {
            get { return (float)(Math.Sin(percentage * Math.PI)); }
        }
    }
}
