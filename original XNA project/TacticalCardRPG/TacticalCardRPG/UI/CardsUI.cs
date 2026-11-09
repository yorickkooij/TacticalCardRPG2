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
using GameManagement.Sound;
using GameManagement.Animators;
using TacticalCardRPG.TurnManagement;

namespace TacticalCardRPG
{
    public class CardsUI:GameObject
    {
        public bool interacted;
        public bool closed;
        Window DeckWindow;
        Field cardField;
        public static Texture2D nature, manmade, building, unit; // the back sides

        Player player; public Player Player { get { return player; } }

        Deck deck;
        Hand hand;
        public FieldRepresentation fieldRep;
        public bool CanMove { get { return fieldRep.canMove; } set { fieldRep.canMove = value; } }
        public InfoWindow info;
        private bool showhand = false;
        public Rectangle TopDeckCard, FieldRect;

        public CardsUI(Player player)
            :base("UI")
        {
            cardField = PlayingMode.cardField;
            this.player = player;
            fieldRep = new FieldRepresentation(this);

            player.AssignUI(this);

            deck = player.Deck;
            hand = player.Hand;

            nature = GameEnvironment.ResourceManager.getResource<Texture2D>("Cards/card_closed_nature");
            manmade = GameEnvironment.ResourceManager.getResource<Texture2D>("Cards/card_closed_manmade");
            building = GameEnvironment.ResourceManager.getResource<Texture2D>("Cards/card_building_back");
            unit = GameEnvironment.ResourceManager.getResource<Texture2D>("Cards/card_unit_back");

            info = new InfoWindow(new Rectangle(GameEnvironment.Resolution.X - 304, 0, 304, GameEnvironment.Resolution.Y));
            Resize();

        }
        public override void Update(GameTime gameTime)
        {
            info.Update(gameTime);
            if (!closed)
            {
                interacted = (hand.interacted ||TopDeckCard.Contains(InputHelper.Get.MPosPoint));
                if (TopDeckCard.Contains(InputHelper.Get.MPosPoint) && InputHelper.Get.MouseLeftButtonPressed())
                {
                    TryDrawCardFromDeck();
                }
            }
            else
                interacted = false;
            base.Update(gameTime);
            hand.Update(gameTime);
            fieldRep.drawSelection = !interacted;
            if(FieldRect.Contains(InputHelper.Get.MPosPoint)&&!interacted)
                fieldRep.Update(gameTime);
        }
        public bool TryDrawCardFromDeck()
        {
            if (hand.SpaceLeft())
            {
                if (hand.AddCard(deck.drawCard()))
                {
                    SoundManager.PlaySound("Sound/card", true);
                    return true;
                }
            }
            return false;
        }

        public override void Draw(GameTime gameTime, SpriteBatch s)
        {
            base.Draw(gameTime, s);
            fieldRep.Draw(gameTime, s);
            if (!closed)
            {
                DeckWindow.Draw(s);
            }
            info.setCard(hand.Active(),false);
            if (info.card == null && fieldRep.CardSelected == null)
                info.setCard(fieldRep.Active(), false);
            //if (PlayingMode.cardFight != null)
            //    info.setCard(PlayingMode.cardFight.active, false);
            if (!closed)
            {
                info.Draw(s);
                CardWindowDraw(gameTime, s);
            }
        }
        public void CardWindowDraw(GameTime gameTime, SpriteBatch s)
        {
            deck.Draw(gameTime, s, this);
            hand.Draw(gameTime, s, this);
        }
        public bool DropCard(Card card)
        {
            if (!showhand) return false;
            Point p = InputHelper.Get.MPosPoint;
            if (FieldRect.Contains(p))
                return fieldRep.DropCard(card);
            else
                return false;
        }
        int handY = 0;
        public void Resize()
        {
            Rectangle deckwindow = new Rectangle(0, GameEnvironment.Resolution.Y - 128, 128, 128);
            DeckWindow = Settings.StandardWindow(deckwindow);
            DeckWindow.settings.draggable = false;
            DeckWindow.settings.hasButtons = false;
            DeckWindow.PositionBox.Height += 2 * DeckWindow.framesize;
            DeckWindow.PositionBox.Y -= 2 * DeckWindow.framesize;
            DeckWindow.PositionBox.Width += 2 * DeckWindow.framesize;

            Rectangle cardwindow = new Rectangle(DeckWindow.PositionBox.Right, GameEnvironment.Resolution.Y - 128, GameEnvironment.Resolution.X - 304 - DeckWindow.PositionBox.Width, 128);
            Window CardWindow = Settings.StandardWindow(cardwindow);
            CardWindow.settings.draggable = false;
            CardWindow.settings.hasButtons = false;
            CardWindow.PositionBox.Height += 2 * CardWindow.framesize;
            CardWindow.PositionBox.Y -= 2 * CardWindow.framesize;
            handY = CardWindow.PositionBox.Y;

            Rectangle detailwindow = new Rectangle(GameEnvironment.Resolution.X - 304, 0, 304, GameEnvironment.Resolution.Y);
            info.Resize(detailwindow);

            FieldRect = new Rectangle(0, 0, detailwindow.X, CardWindow.PositionBox.Y);
            fieldRep.ScreenLocation = FieldRect;
            
            CardWindow.PositionBox.Y = DeckWindow.PositionBox.Y  = !showhand ? handY + hand.Position.Height : handY;

            deck.Resize(new Rectangle(DeckWindow.PositionBox.X, DeckWindow.PositionBox.Y, DeckWindow.PositionBox.Height, DeckWindow.PositionBox.Height));
            hand.Resize(new Rectangle(CardWindow.PositionBox.Left, CardWindow.PositionBox.Top, CardWindow.PositionBox.Width, deck.Box.Height));
        }
        public Deck GetDeck()
        {
            return deck;
        }
        public Hand GetHand()
        {
            return hand;
        }
        public bool ShowHand
        {
            get { return showhand; }
            set
            {
                if (showhand == value) return;
                else
                {
                    showhand = value;
                    hand.SetCardDragDropAbility(value);
                    Vector2 travel = (value ? -1 : 1) * new Vector2(0, hand.Size.Height);
                    Vector2 handpos = hand.Location;
                    Vector2 deckpos = deck.Location;
                    Vector2 deckpos2 = DeckWindow.Location;
                    handpos.Y = deckpos.Y = deckpos2.Y = value ? handY + hand.Position.Height : handY;
                    Animator handanim = new Animator(.6f, Easing.EaseIn(EasingType.Cubic),
                        (float x) => hand.Location = handpos + x * travel, null);
                    handanim.pause = value;
                    if(handanim.pause)new Waiter(.2f, () => handanim.pause = false);
                    new Animator(.6f, Easing.EaseIn(EasingType.Cubic),
                        (float x) => deck.Location = deckpos + x * travel, null);
                    new Animator(.6f, Easing.EaseIn(EasingType.Cubic),
                        (float x) => DeckWindow.Location = deckpos2 + x * travel, null);
                }
            }
        }
    }
   
 

}
