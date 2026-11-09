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
using TacticalCardRPG.TurnManagement;

namespace TacticalCardRPG
{
    public class Hand:SortedCardGroupWindow
    {
        int MaxCards;
        Player player;

        public Hand(Player player, int maxCards, Rectangle position)
            :base(null,position,1,false,true,true)
        {
            MaxCards = maxCards;
            Resize(position);
            this.player = player;
            this.OnDropCard = WhenDropCard;
        }

        public Hand(Player player, int maxCards)
            :base(null,new Rectangle(0,0,1,1),1,false,true,true)
        {
            MaxCards = maxCards;
            this.OnDropCard = WhenDropCard;
            this.player = player;
        }

        public bool AddCard(Card card)
        {
            if (card == null) return false;
            card.Owner = player;
            if (cards == null) { AddACard(card); return true; }
            else if (Count < MaxCards) { AddACard(card); return true; }
            return false;
        }
        void WhenDropCard(Card c, Point p)
        {
            if (player.UI.DropCard(c))
                RemoveACard(c);
        }

        public bool SpaceLeft()
        {
            return Count < MaxCards;
        }
    }
}
