using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.GamerServices;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Media;
using GameManagement.GameObjects;
using GameManagement;
using TacticalCardRPG.Cards;
using UI;
using TacticalCardRPG.UI;
using GameManagement.Animators;

namespace TacticalCardRPG
{
    public class InfoWindow:Window
    {
        public Card card, activeCard, currentlyDrawing;

        CardInWindow bigPic;
        DisplayedCards unitDisplay, buildingDisplay;
        TextWindowObject text;
        TextWindowObject unitsTitle = new TextWindowObject("Units"), buildingsTitle = new TextWindowObject("Buildings");

        public InfoWindow(Rectangle position)
            :base(Settings.standardWindowSettings,position)
        {
            settings.outlinecenter = true;
            Resize(position);
            settings.hasButtons = false;
        }
        public void ResetObjects()
        {
            bigPic = new CardInWindow(currentlyDrawing, 3, false);
            bigPic.hover = false;
            if (currentlyDrawing == null)
            {
                SetObjects(new WindowObject[,] { { bigPic } }); return;
            }
            text = new TextWindowObject(currentlyDrawing.desc);
            text.SetWidth(PositionBox.Width - 32);
            if (currentlyDrawing is FieldCard)
            {
                Rectangle displaysizes = new Rectangle(0, 0, PositionBox.Width - 32, 168);
                unitDisplay = (currentlyDrawing as FieldCard).UnitCapacity>0?
                    new DisplayedCards((currentlyDrawing as FieldCard).Units, displaysizes, this):null;
                buildingDisplay = (currentlyDrawing as FieldCard).BuildingCapacity>0?
                    new DisplayedCards((currentlyDrawing as FieldCard).Buildings, displaysizes, this):null;
            }
            else
            {
                unitDisplay = null; buildingDisplay = null;
            }

            SetObjects(new WindowObject[,]{
                {bigPic},
                {text},
                {(unitDisplay!=null?unitsTitle:null)},
                {unitDisplay},
                {(buildingDisplay!=null?buildingsTitle:null)},
                {buildingDisplay},
            });
        }
        public void setCard(Card card, bool active)
        {
            if (card == null) return;
            this.card = card;
            if (!active && activeCard == null) currentlyDrawing = card;
            if (active)
            {
                currentlyDrawing = card;
                activeCard = card;
                //grow and shrink
                new Animator(.2f, Easing.EaseInOut(EasingType.Cubic), (float f) => bigPic.extrazoom = f / 2, () =>
                        new Animator(.3f, Easing.EaseOut(EasingType.Sine), (float f) => bigPic.extrazoom = (1 - f) / 2));
                //the jiggle part
                if (GameEnvironment.Random.Next() % 2 == 0)
                {
                    new Animator(.2f, Easing.Ease(3, EasingType.Sine), (float f) => bigPic.rotation = f / 3,
                        () => new Animator(.2f, Easing.EaseInOut(EasingType.Sine), (float f) => bigPic.rotation = (1 - f) / 3));
                }
                else
                {
                    new Animator(.2f, Easing.Ease(3, EasingType.Sine), (float f) => bigPic.rotation = -f / 3,
                       () => new Animator(.2f, Easing.EaseInOut(EasingType.Sine), (float f) => bigPic.rotation = -(1 - f) / 3));
                }
            }
            ResetObjects();
        }
        public void noActiveCard()
        {
            activeCard = null;
        }
        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);
            if (card == null && activeCard == null) { currentlyDrawing = null; ResetObjects(); }
            card = null;
        }
        private class DisplayedCards : CardGroupWindow
        {
            InfoWindow info;
            public DisplayedCards(Card[] cards,Rectangle position, InfoWindow info)
                : base(cards, position,2, false, true, false, 1)
            {
                this.info = info;
                setDelegates(ClickCard, null, null);
            }

            public int preferredHeight()
            {
                if (cards == null) return 0;
                return 16+(cards.Length / 4 + 1) * 66 * zoom + 16;
            }
            public bool Empty()
            {
                if(cards==null) return true;
                return cards.Length == 0;
            }
            public void ClickCard(Card c)
            {
                if (c != null)
                {
                    info.setCard(c, true);
                }
            }
        }
    }
}
