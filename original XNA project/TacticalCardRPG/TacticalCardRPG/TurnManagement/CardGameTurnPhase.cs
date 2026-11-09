using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using GameManagement;

namespace TacticalCardRPG.TurnManagement
{
    class CardGameTurnPhase:TurnPhase
    {
        protected Player player;
        public Player Player { get { return player; } }

        public CardGameTurnPhase(Player p)
        {
            player = p;
        }
        public virtual void TryAI()
        {
        }
    }
}
