using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using TacticalCardRPG.UI;
using TacticalCardRPG.FieldExtensions;
using GameManagement;
using TacticalCardRPG.TurnManagement;

namespace TacticalCardRPG.AI
{
    class MovementAI : IMovementAI
    {
        public IMove[] getMoves(Field field, Player myPlayer)
        {
            int AP = PlayingMode.ActivePlayer.AP;
            FieldCard[] populated = field.PopulatedCards(myPlayer);
            FieldCard[] possibles = field.CardsWithSpaceForUnits(myPlayer);

            FieldCard[] attackables = field.AttackableCards(myPlayer);

            List<IMove> MoveList = new List<IMove>();

            foreach (FieldCard from in populated)
                foreach (FieldCard to in possibles)
                {
                    float cost = field.Pathcost(from, to);
                    if (cost >= 0 && cost < AP)
                        if (from != to)
                            foreach (Unit u in from.Units)
                            {
                                if (u != null && from != null && to != null)
                                    MoveList.Add(new MoveMove(u, to, 0));
                            }
                }

            foreach (FieldCard victim in attackables)
                foreach (FieldCard aggressor in field.CardsNeighbours(victim))
                {
                    if (aggressor != null && aggressor.Owner == myPlayer && aggressor.UnitCount > 0)
                        MoveList.Add(new AttackMove(aggressor, victim, 0));
                }
            return MoveList.ToArray();
        }

        public int EvaluateMove(FieldCard from, FieldCard to)
        {
            throw new NotImplementedException();
        }
    }
    public interface IMove
    {
        int score { get; }
        void Execute(Field f);
    }
    public class MoveMove : IMove // I like to move it, move it
    {
        public Equipable movedCard;
        public FieldCard destination;
        public int score { get { return Score; } }
        int Score;

        public MoveMove(Equipable card, FieldCard to, int score)
        {
            this.movedCard = card;
            this.destination = to;
            this.Score = score;
        }
        public virtual void Execute(Field f)
        {
            if (movedCard.Owner != PlayingMode.ActivePlayer) return;
            int cost = (int)f.Pathcost(movedCard.PlacedOn, destination);
            if (cost > 0 && movedCard.Owner.AP >= cost)
            {
                movedCard.PlacedOn.RemoveCard(movedCard);
                if (!destination.Addcard(movedCard))
                    throw new Exception("Movement AI problem: invalid move!");
                movedCard.Owner.AP -= cost;
            }
        }
    }
    public class AttackMove : IMove
    {
        public FieldCard from, to;
        public int score { get { return Score; } }
        int Score;

        public AttackMove(FieldCard from, FieldCard to, int score)
        {
            this.from = from; this.to = to;
            this.Score = score;
        }
        public void Execute(Field f)
        {
            PlayingMode.Fight(from, to);
        }
    }
}
