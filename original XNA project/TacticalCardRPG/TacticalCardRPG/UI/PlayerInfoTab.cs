using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using UI;
using TacticalCardRPG.TurnManagement;
using Microsoft.Xna.Framework;
using GameManagement.Animators;
using GameManagement;

namespace TacticalCardRPG.UI
{
    public class PlayerInfoTab:FitWindow
    {
        Player p;
        TextWindowObject food, wood, metal, AP;
        ImageWindowObject foodicon, woodicon, metalicon, apicon;
        bool extended;
        public bool Extended
        {
            get { return extended; }
            set
            {
                extended = value;
            }
        }
        public int defaultY;
        PlayerInfoTab(Player p, Point position, WindowObject[,] objects)
            :base(Settings.standardWindowSettings, position, objects)
        {
            this.p = p;
        }
        public static PlayerInfoTab InfoTab(Player p, Point pos)
        {
            TextWindowObject food = new TextWindowObject("" + p.Food + "  ");
            TextWindowObject wood = new TextWindowObject("" + p.Wood + "  ");
            TextWindowObject metal = new TextWindowObject("" + p.Metal + "  ");
            TextWindowObject ap = new TextWindowObject("" + p.AP + "  ");
            ImageWindowObject foodicon = new ImageWindowObject("icon_food", 1);
            ImageWindowObject woodicon = new ImageWindowObject("icon_wood", 1);
            ImageWindowObject metalicon = new ImageWindowObject("icon_metal", 1);
            ImageWindowObject apicon = new ImageWindowObject("icon_AP", 1);

            WindowObjectTable stuff = new WindowObjectTable(new WindowObject[,]{
                {new ImageWindowObject("Mugshots/earl_1")},
                {new TextWindowObject("Player "+p.Id)}
            });
            WindowObjectTable obj = new WindowObjectTable(new WindowObject[,]{
                { foodicon, food },
                { woodicon, wood },
                { metalicon, metal },
                { apicon, ap }
            });
            PlayerInfoTab x = new PlayerInfoTab(p, pos, new WindowObject[,] { { new WindowObject[,] { { stuff, obj } }.makeTable(WindowObjectTable.Alignment.MidCenter) } });
            x.food = food; x.wood = wood; x.metal = metal; x.AP = ap;
            x.foodicon = foodicon; x.woodicon = woodicon; x.metalicon = metalicon; x.apicon = apicon;
            x.settings.hasButtons = false;
            x.settings.draggable = false;
            x.PositionBox.Y -= x.Size.Height - 24;
            x.defaultY = x.PositionBox.Y;
            return x;
        }
        bool isdown = false;
        Animator lastAnim;
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            food.SetString("" + p.Food);
            wood.SetString("" + p.Wood);
            metal.SetString("" + p.Metal);
            AP.SetString("" + p.AP);
            if ((extended || PositionBox.Contains(InputHelper.Get.MPosPoint)) && !isdown)
            {
                int move = -PositionBox.Y;
                if(lastAnim!=null)lastAnim.delete = true;
                lastAnim = new Animator(0.75f, Easing.EaseIn(EasingType.Quadratic), (float x) => PositionBox.Y = (int)(x * move + defaultY));
                isdown = true;
            }
            if ((!extended && !PositionBox.Contains(InputHelper.Get.MPosPoint)) && isdown)
            {
                if (lastAnim != null) lastAnim.delete = true;
                int move = PositionBox.Y - defaultY;
                lastAnim = new Animator(0.75f, Easing.EaseIn(EasingType.Quadratic), (float x) => PositionBox.Y = (int)((1-x) * move + defaultY));
                isdown = false;
            }

        }
        public Vector2 ImageLocation(HarvestType t)
        {
            switch (t)
            {
                case(HarvestType.Food): return new Vector2(foodicon.Position.X,foodicon.Position.Y);
                case (HarvestType.Wood): return new Vector2(woodicon.Position.X, woodicon.Position.Y);
                case (HarvestType.Metal): return new Vector2(metalicon.Position.X, metalicon.Position.Y);
                default: return new Vector2(apicon.Position.X, apicon.Position.Y);
            }
        }
    }

}
