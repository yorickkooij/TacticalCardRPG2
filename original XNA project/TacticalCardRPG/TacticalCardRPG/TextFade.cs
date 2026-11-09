using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using GameManagement.Animators;
using GameManagement.GameObjects;
using GameManagement;
using Microsoft.Xna.Framework.Graphics;
using UI;
using Microsoft.Xna.Framework;

namespace TacticalCardRPG
{
    class TextFade:GameObject
    {
        VoidDelegate finish;
        TextGameObject textobj;
        ColoredRectangle bg;
        public TextFade(string text, VoidDelegate onFinish = null, bool onlyText = false)
            :base("")
        {
            textobj = textGet(text, done);
            bg = getFade();
            try
            {
                if(!onlyText)GameStateManager.Get.CurrentGameState.AddObject(bg);
                GameStateManager.Get.CurrentGameState.AddObject(textobj);
            }
            catch
            {
            }
            finish = onFinish;
        }
        private static TextGameObject textGet(string text, Action done)
        {
            TextGameObject t = new TextGameObject(text, Settings.textfont, new Color(0,0,0,0),3f);
            new Animator(2f, Easing.EaseOutIn(EasingType.Cubic),
                (float x) => t.color = new Color((float)Math.Sin(x * Math.PI), (float)Math.Sin(x * Math.PI), (float)Math.Sin(x * Math.PI), (float)Math.Sin(x * Math.PI)));
            Vector2 pos = new Vector2(0, GameEnvironment.Resolution.Y / 2);
            Vector2 travel = new Vector2(GameEnvironment.Resolution.X, 0);
            new Animator(2f, Easing.EaseOutIn(EasingType.Cubic),
                (float x) => t.Position = pos + x * travel,done);
            return t;
        }
        private static ColoredRectangle getFade()
        {
            ColoredRectangle r = new ColoredRectangle(GameEnvironment.Resolution, Color.Transparent);
            new Animator(2f, Easing.EaseInOut(EasingType.Cubic),
                (float x) => r.color = new Color(0,0,0,0.6f*(float)Math.Sin(x*Math.PI)));
            return r;
        }
        private void done()
        {
            GameStateManager.Get.CurrentGameState.GamestateObjects.Remove(textobj);
            GameStateManager.Get.CurrentGameState.GamestateObjects.Remove(bg);
            if(finish!=null)
                finish();
        }
    }
}
