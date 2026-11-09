using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using GameManagement;

namespace TacticalCardRPG.TurnManagement
{
    class TurnManager:TurnPhaseManager
    {
        Player[] players;
        public TurnManager(Player[] players)
        {
            this.players = players;
            MakeTurns();
        }
        void MakeTurns()
        {
            TurnPhase first = null, last = null;
            foreach (Player p in players)
            {
                if (p == null)
                    return;
                HarvestingPhase h = new HarvestingPhase(p);
                if (last != null) last.Initialise(h);
                else first = h;

                PlacementPhase pl = new PlacementPhase(p);
                h.Initialise(pl);

                MovementPhase m = new MovementPhase(p);
                pl.Initialise(m);
                last = m;
            }
            last.Initialise(first);
            current = first;
        }
        public void Activate()
        {
            current.Activate();
        }
        public Player ActivePlayer
        {
            get { return (current as CardGameTurnPhase).Player; }
        }
        public void TryAI()
        {
            if (ActivePlayer.GetAI != null)
                (current as CardGameTurnPhase).TryAI();
        }


    }
}
