using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using GameManagement.GameObjects;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using GameManagement.Animators;
using GameManagement;

namespace TacticalCardRPG.TurnManagement
{
    public enum HarvestType
    {
        Food,
        Wood,
        Metal,
        AP
    }
    class HarvestingIteration:SpriteGameObject
    {
        FieldCard c;
        HarvestType t;
        public Vector2 pos, movement;
        public bool done = false;
        HarvestingIteration(string spriteAssetName, FieldCard c, HarvestType t)
            : base(spriteAssetName)
        {
            this.c = c;
            this.t = t;
            new Animator(2f, Easing.EaseIn(EasingType.Quadratic), (float x) => Position = pos + x * movement, Done);
        }
        void Done()
        {
            if(!done)
            switch (t)
            {
                case (HarvestType.Food): c.Owner.Food += c.Food; break;
                case (HarvestType.Wood): c.Owner.Wood += c.Wood; break;
                case (HarvestType.Metal): c.Owner.Metal += c.Metal; break;
                case (HarvestType.AP): c.Owner.AP += c.AP; break;
            }
            done = true;
            GameStateManager.Get.CurrentGameState.RemoveObject(this);
        }
        public static HarvestingIteration Make(HarvestType t, FieldCard c, Vector2 from, Vector2 to)
        {
            string s="";
            switch (t)
            {
                case (HarvestType.Food): s = "icon_food"; break;
                case (HarvestType.Wood): s = "icon_wood"; break;
                case (HarvestType.Metal): s = "icon_metal"; break;
                case (HarvestType.AP): s = "icon_AP"; break;
            }
            HarvestingIteration h = new HarvestingIteration(s, c, t);
            h.Position = from;
            h.pos = from;
            h.movement = to - from;
            GameStateManager.Get.CurrentGameState.AddObject(h);
            return h;
        }
    }
}
