using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using System.Collections.Generic;

namespace GameManagement.GameObjects
{
    public class AnimatedGameObject:GameObject
    {
        Dictionary<string, Animation> AnimationList;
        protected Animation current;
        public AnimatedGameObject(string ID,Vector2 position, Animation animation)
            : base(ID)
        {
            this.position = position;

            this.boundingBox = new Rectangle();
            boundingBox.Width = animation.Width;
            boundingBox.Height = animation.Height;

            this.current = animation;
            AnimationList = new Dictionary<string, Animation>();
        }

        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            current.Update(gameTime);
        }
        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            current.Draw(position, s);
        }

        public void AddAnimation(string ID, Animation animation)
        {
            AnimationList.Add(ID, animation);
        }

        public void PlayAnimation(string ID)
        {
            Animation anim;
            AnimationList.TryGetValue(ID, out anim);
            anim.Reset();
            current = anim;
        }
    }
}
