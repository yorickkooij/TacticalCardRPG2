using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using TacticalCardRPG.UI;
using CardBluePrints;
using TacticalCardRPG.AI;

namespace TacticalCardRPG.TurnManagement
{
    public class Player
    {
        private static int lastId = 0;
        private int id;
        public int Id { get { return id; } }
        Color color; public Color Color { get { return color; } }

        AI.AbstractAI ai;
        public AI.AbstractAI GetAI { get { return ai; } }

        Hand hand; public Hand Hand { get { return hand; } }
        Deck deck; public Deck Deck { get { return deck; } }
        CardsUI ui; public CardsUI UI { get { return ui; } }
        public PlayerInfoTab infoTab;

        public int Food = 20, Wood = 20, Metal = 20, AP = 20;

        public Player()
        {
            lastId++;
            id = lastId;
            switch (id)
            {
                case (1): color = new Color(200, 58, 34); break;
                case (2): color = new Color(39, 148, 163); break;
                case (3): color = new Color(109, 158, 65); break;
                default: break;
            }
            deck = new Deck(this);
            for (int i = 0; i < 7; i++)
            {
                foreach (Card c in CardBluePrint.GetAllCards())
                    deck.AddCard(c);
            }
            deck.Shuffle();
            hand = new Hand(this, 999);
            hand.AddCard(CardBluePrint.MakeCard("Village"));

            if(id>4)
            {
                throw new Exception("Having more than 4 players is not such a good idea, graphically speaking, that is. I");
            }
        }
        public void AssignUI(CardsUI ui)
        {
            this.ui = ui;
        }

        public static void resetIdCounter()
        {
            lastId = 0;
        }

        public void SetAI(AI.AbstractAI ai)
        {
            this.ai = ai;
        }
    }
}
